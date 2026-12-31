import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  Events,
  GatewayIntentBits,
  OverwriteType,
  Partials,
  PermissionFlagsBits,
} from "discord.js";
import {
  DEFAULT_CATEGORY_ID,
  DEFAULT_INFO_CHANNEL_ID,
  memberIdFromTopic,
  openingLine,
  stageFromBotText,
  welcomeButtons,
  welcomeChannelName,
  welcomeEmbed,
  welcomeReply,
  welcomeTopic,
} from "./welcome.js";

const token = process.env.WELCOME_BOT_TOKEN?.trim();
const CATEGORY_ID = process.env.WELCOME_CATEGORY_ID?.trim() || DEFAULT_CATEGORY_ID;
const INFO_CHANNEL_ID = process.env.INFO_CHANNEL_ID?.trim() || DEFAULT_INFO_CHANNEL_ID;
const SITE_URL = (process.env.SITE_URL?.trim() || "https://ventrio.xyz").replace(/\/+$/, "");
// Discord allows 50 channels per category.
const CATEGORY_LIMIT = 50;
// Wait for the member to stop typing for a moment so several quick messages get one reply.
const REPLY_DEBOUNCE_MS = 3000;

if (!token) {
  console.error("Set WELCOME_BOT_TOKEN to the welcome bot's token.");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  // Lets leave events through for members who weren't cached.
  partials: [Partials.GuildMember],
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pending = new Map();
const queues = new Map();

function welcomeCategory(guild) {
  const category = guild.channels.cache.get(CATEGORY_ID);

  return category?.type === ChannelType.GuildCategory ? category : null;
}

function welcomeChannelsIn(category) {
  return [...category.children.cache.values()].filter(
    (channel) => channel.type === ChannelType.GuildText && memberIdFromTopic(channel.topic),
  );
}

// Chats opened by the old site bot have no member ID in the topic; add it from the member's permission overwrite.
async function adoptLegacyChannels(guild) {
  const category = welcomeCategory(guild);

  for (const channel of category?.children.cache.values() ?? []) {
    if (channel.type !== ChannelType.GuildText || memberIdFromTopic(channel.topic)) {
      continue;
    }

    const username = /^Welcome chat for (.+)$/.exec(channel.topic ?? "")?.[1];
    if (!username) {
      continue;
    }

    // The old site bot also has a member overwrite, so skip bots to find the actual member.
    for (const overwrite of channel.permissionOverwrites.cache.values()) {
      if (overwrite.type !== OverwriteType.Member) {
        continue;
      }

      const user = await client.users.fetch(overwrite.id).catch(() => null);

      if (user && !user.bot) {
        await channel.setTopic(welcomeTopic(username, user.id));
        break;
      }
    }
  }
}

// Reads where the chat is from the bot's latest question, so nothing needs to be stored.
async function conversationStage(channel) {
  const messages = [...(await channel.messages.fetch({ limit: 50 })).values()].sort(
    (a, b) => b.createdTimestamp - a.createdTimestamp,
  );

  for (const message of messages) {
    if (message.author.id !== client.user.id) {
      continue;
    }

    if (message.embeds.length > 0) {
      return "done";
    }

    const stage = stageFromBotText(message.content);

    if (stage !== null) {
      return stage;
    }
  }

  // The bot only goes quiet after the closing embed, so a long stretch without a bot question means the chat is done.
  return messages.length >= 50 ? "done" : 0;
}

async function say(channel, content) {
  await channel.sendTyping().catch(() => undefined);
  await sleep(Math.min(900 + content.length * 25, 3500));
  await channel.send({ content, allowedMentions: { parse: [] } });
}

async function openWelcomeChannel(member) {
  if (member.user.bot) {
    return;
  }

  const category = welcomeCategory(member.guild);

  if (!category) {
    console.error(`Welcome category ${CATEGORY_ID} not found, or the bot can't see it.`);
    return;
  }

  const channels = welcomeChannelsIn(category);

  if (channels.some((channel) => memberIdFromTopic(channel.topic) === member.id)) {
    return;
  }

  if (category.children.cache.size >= CATEGORY_LIMIT) {
    const oldest = channels.sort((a, b) => a.createdTimestamp - b.createdTimestamp)[0];

    await oldest?.delete("Welcome category is full");
  }

  const { everyone } = member.guild.roles;
  const custom = new Set([everyone.id, member.id, client.user.id]);
  // Keeps the category's role permissions, then hides the channel from everyone but the member and the bot.
  const permissionOverwrites = [
    ...category.permissionOverwrites.cache
      .filter((overwrite) => !custom.has(overwrite.id))
      .map(({ id, type, allow, deny }) => ({ id, type, allow, deny })),
    { id: everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    {
      id: client.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.EmbedLinks,
        PermissionFlagsBits.ReadMessageHistory,
      ],
    },
    {
      id: member.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks,
      ],
    },
  ];
  const channel = await member.guild.channels.create({
    name: welcomeChannelName(member.user.username),
    type: ChannelType.GuildText,
    parent: category.id,
    topic: welcomeTopic(member.user.username, member.id),
    permissionOverwrites,
    reason: "Welcome channel for a new member",
  });

  await channel.send({ content: openingLine(member.id), allowedMentions: { users: [member.id] } });
  console.log(`Opened #${channel.name} for ${member.user.username}`);
}

// A member who leaves before finishing doesn't need their channel anymore.
async function closeUnfinished(member) {
  const category = welcomeCategory(member.guild);

  for (const channel of category ? welcomeChannelsIn(category) : []) {
    if (memberIdFromTopic(channel.topic) === member.id && (await conversationStage(channel)) !== "done") {
      await channel.delete("Member left before finishing the welcome chat");
    }
  }
}

async function respond(channel, text) {
  const stage = await conversationStage(channel);

  if (stage === "done") {
    return;
  }

  const reply = welcomeReply(stage, text);

  for (const message of reply.messages) {
    await say(channel, message);
  }

  if (!reply.finish) {
    return;
  }

  const links = {
    siteUrl: SITE_URL,
    infoChannelId: INFO_CHANNEL_ID,
    infoChannelUrl: `https://discord.com/channels/${channel.guild.id}/${INFO_CHANNEL_ID}`,
  };
  const row = new ActionRowBuilder().addComponents(
    welcomeButtons(links).map(({ label, url }) =>
      new ButtonBuilder().setLabel(label).setURL(url).setStyle(ButtonStyle.Link),
    ),
  );

  await sleep(800);
  await channel.send({ embeds: [new EmbedBuilder(welcomeEmbed(links))], components: [row] });
}

function onMessage(message) {
  const { channel } = message;

  if (message.author.bot || !message.inGuild() || channel.parentId !== CATEGORY_ID) {
    return;
  }

  if (memberIdFromTopic(channel.topic) !== message.author.id) {
    return;
  }

  const queued = pending.get(channel.id);

  clearTimeout(queued?.timer);

  const text = [...(queued?.text ?? []), message.content];
  const timer = setTimeout(() => {
    pending.delete(channel.id);
    // One reply at a time per channel, so the stage is read after the previous reply was sent.
    const next = (queues.get(channel.id) ?? Promise.resolve())
      .then(() => respond(channel, text.join(" ")))
      .catch((error) => console.error("Welcome reply failed", error));

    queues.set(channel.id, next);
  }, REPLY_DEBOUNCE_MS);

  pending.set(channel.id, { timer, text });
}

client.once(Events.ClientReady, async (ready) => {
  console.log(`Welcome bot online as ${ready.user.tag}`);

  for (const guild of ready.guilds.cache.values()) {
    await adoptLegacyChannels(guild).catch((error) =>
      console.error("Could not update old welcome chats", error),
    );
  }
});
client.on(Events.GuildMemberAdd, (member) =>
  openWelcomeChannel(member).catch((error) =>
    console.error(`Could not open a welcome channel for ${member.id}`, error),
  ),
);
client.on(Events.GuildMemberRemove, (member) =>
  closeUnfinished(member).catch((error) => console.error("Welcome cleanup failed", error)),
);
client.on(Events.MessageCreate, onMessage);
client.on(Events.Error, (error) => console.error("Discord error", error));

client.login(token).catch((error) => {
  if (/disallowed ?intents|privileged intent/i.test(`${error.code} ${error}`)) {
    console.error(
      'Turn on "Server Members Intent" and "Message Content Intent" in the Discord Developer Portal (Bot tab), then redeploy.',
    );
  } else {
    console.error("Login failed. Check WELCOME_BOT_TOKEN.", error);
  }

  process.exit(1);
});
