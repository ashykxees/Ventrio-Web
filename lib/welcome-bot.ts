import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  type Client,
  type GuildMember,
  type Message,
  type PartialGuildMember,
  type TextChannel,
} from "discord.js";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site";
import {
  DEFAULT_INFO_CHANNEL_ID,
  DEFAULT_WELCOME_CATEGORY_ID,
  openingLine,
  welcomeButtons,
  welcomeChannelName,
  welcomeEmbed,
  welcomeReply,
  type WelcomeStage,
} from "@/lib/welcome";

// Discord allows 50 channels per category.
const CATEGORY_LIMIT = 50;
// Wait for the member to stop typing for a moment so several quick messages get one reply.
const REPLY_DEBOUNCE_MS = 3000;

const openChannels = new Set<string>();
const pending = new Map<string, { timer: ReturnType<typeof setTimeout>; text: string[] }>();

// DISCORD_WELCOME_CATEGORY_ID="off" turns welcome channels off.
export function getWelcomeCategoryId(): string | null {
  const configured = process.env.DISCORD_WELCOME_CATEGORY_ID?.trim();

  return configured?.toLowerCase() === "off" ? null : configured || DEFAULT_WELCOME_CATEGORY_ID;
}

function getInfoChannelId(): string {
  return process.env.DISCORD_INFO_CHANNEL_ID?.trim() || DEFAULT_INFO_CHANNEL_ID;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function say(channel: TextChannel, content: string) {
  await channel.sendTyping().catch(() => undefined);
  await sleep(Math.min(900 + content.length * 25, 3500));
  await channel.send({ content, allowedMentions: { parse: [] } });
}

export async function loadOpenWelcomeChannels() {
  const open = await prisma.welcomeChannel.findMany({
    where: { completedAt: null },
    select: { channelId: true },
  });

  for (const { channelId } of open) {
    openChannels.add(channelId);
  }
}

async function makeRoom(member: GuildMember, categoryId: string) {
  const category = await member.guild.channels.fetch(categoryId);

  if (!category || category.type !== ChannelType.GuildCategory) {
    throw new Error(`Welcome category ${categoryId} not found`);
  }

  if (category.children.cache.size < CATEGORY_LIMIT) {
    return;
  }

  // Full: delete the oldest welcome channel, finished ones first.
  const oldest = await prisma.welcomeChannel.findFirst({
    where: { guildId: member.guild.id },
    orderBy: [{ completedAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
  });

  if (oldest) {
    await deleteWelcomeChannel(member.client, oldest.channelId);
  }
}

async function deleteWelcomeChannel(client: Client, channelId: string) {
  openChannels.delete(channelId);
  const channel = await client.channels.fetch(channelId).catch(() => null);

  await channel?.delete().catch(() => undefined);
  await prisma.welcomeChannel.deleteMany({ where: { channelId } });
}

export async function openWelcomeChannel(member: GuildMember) {
  const categoryId = getWelcomeCategoryId();

  if (!categoryId || member.user.bot) {
    return;
  }

  try {
    const existing = await prisma.welcomeChannel.findFirst({
      where: { guildId: member.guild.id, discordId: member.id },
    });

    if (existing) {
      if (await member.guild.channels.fetch(existing.channelId).catch(() => null)) {
        return;
      }

      await prisma.welcomeChannel.delete({ where: { id: existing.id } });
    }

    await makeRoom(member, categoryId);

    // No overwrites here, so the channel copies the category's permissions (the roles that can see it).
    const channel = await member.guild.channels.create({
      name: welcomeChannelName(member.user.username),
      type: ChannelType.GuildText,
      parent: categoryId,
      topic: `Welcome chat for ${member.user.username}`,
      reason: "Ventrio welcome channel for a new member",
    });
    const botId = member.client.user.id;

    await channel.permissionOverwrites.edit(botId, {
      ViewChannel: true,
      SendMessages: true,
      EmbedLinks: true,
      ReadMessageHistory: true,
    });
    await channel.permissionOverwrites.edit(member.guild.roles.everyone, { ViewChannel: false });
    await channel.permissionOverwrites.edit(member.id, {
      ViewChannel: true,
      SendMessages: true,
      ReadMessageHistory: true,
      AttachFiles: true,
      EmbedLinks: true,
    });

    await prisma.welcomeChannel.create({
      data: { guildId: member.guild.id, channelId: channel.id, discordId: member.id },
    });
    openChannels.add(channel.id);

    await channel.send({ content: openingLine(member.id), allowedMentions: { users: [member.id] } });
  } catch (error) {
    console.error(`[discord] Could not open a welcome channel for ${member.id}`, error);
  }
}

export async function closeWelcomeChannelOnLeave(member: GuildMember | PartialGuildMember) {
  const open = await prisma.welcomeChannel.findMany({
    where: { guildId: member.guild.id, discordId: member.id, completedAt: null },
  });

  for (const record of open) {
    await deleteWelcomeChannel(member.client, record.channelId);
  }
}

async function respond(channel: TextChannel, discordId: string, text: string) {
  const record = await prisma.welcomeChannel.findUnique({ where: { channelId: channel.id } });

  if (!record || record.completedAt || record.discordId !== discordId) {
    return;
  }

  const reply = welcomeReply(record.stage as WelcomeStage, text);

  await prisma.welcomeChannel.update({
    where: { id: record.id },
    data: { stage: reply.next, completedAt: reply.finish ? new Date() : null },
  });

  if (reply.finish) {
    openChannels.delete(channel.id);
  }

  for (const message of reply.messages) {
    await say(channel, message);
  }

  if (!reply.finish) {
    return;
  }

  const siteUrl = getSiteUrl();
  const infoChannelId = getInfoChannelId();
  const links = {
    siteUrl,
    infoChannelId,
    infoChannelUrl: `https://discord.com/channels/${channel.guild.id}/${infoChannelId}`,
  };
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    welcomeButtons(links).map(({ label, url }) =>
      new ButtonBuilder().setLabel(label).setURL(url).setStyle(ButtonStyle.Link),
    ),
  );

  await sleep(800);
  await channel.send({ embeds: [new EmbedBuilder(welcomeEmbed(links))], components: [row] });
}

export function handleWelcomeMessage(message: Message) {
  if (message.author.bot || !message.inGuild() || !openChannels.has(message.channelId)) {
    return;
  }

  const channel = message.channel as TextChannel;
  const key = `${message.channelId}:${message.author.id}`;
  const queued = pending.get(key);

  if (queued) {
    clearTimeout(queued.timer);
  }

  const text = [...(queued?.text ?? []), message.content];
  const timer = setTimeout(() => {
    pending.delete(key);
    respond(channel, message.author.id, text.join(" ")).catch((error) =>
      console.error("[discord] Welcome reply failed", error),
    );
  }, REPLY_DEBOUNCE_MS);

  pending.set(key, { timer, text });
}
