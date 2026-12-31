// Pure welcome-channel conversation logic (no discord.js imports) so it can be unit tested with `node --test`.

export const DEFAULT_WELCOME_CATEGORY_ID = "1588308816934731848";
export const DEFAULT_INFO_CHANNEL_ID = "1560115008053186641";

// Stage = which question the bot is waiting on an answer to.
export const WELCOME_STAGES = ["projects", "challenge", "goal"] as const;
export type WelcomeStage = 0 | 1 | 2;

export type WelcomeReply = { messages: string[]; next: WelcomeStage; finish: boolean };
export type Pick = <T>(options: readonly T[]) => T;

export const randomPick: Pick = (options) => options[Math.floor(Math.random() * options.length)];

export const FINAL_LINE = "Well you seem like a very cool person, welcome to Ventrio!";

export function welcomeChannelName(username: string): string {
  const slug = username
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

  return `welcome-${slug || "member"}`;
}

export function openingLine(discordId: string): string {
  return `Hey <@${discordId}>! Welcome to Ventrio, do you have any projects you're currently working on?`;
}

const clean = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();

const GREETING = /^(hi+|hey+|hello+|yo+|sup|wassup|what'?s up|hola|howdy|thanks?( you)?|ty)[!. ]*$/;
const NO_PROJECT =
  /^(no+|nah+|nope|not (really|yet|rn|right now)|none|nothing( yet)?|idk|i don'?t know)\b|\b(not working on|don'?t have (any|a)|haven'?t started|no projects?|looking for (an )?idea)/;

type Topic = { pattern: RegExp; lines: readonly string[] };

const PROJECT_TOPICS: Topic[] = [
  {
    pattern: /\b(app|apps|software|saas|website|site|web ?site|code|coding|program|ai|bot|game)\b/,
    lines: [
      "Building tech? That's awesome. We've got a bunch of builders here who'd love to see it.",
      "Love that. Shipping software as a teen is no joke.",
    ],
  },
  {
    pattern: /\b(cloth(ing|es)|brand|merch|apparel|shirts?|hoodies?|streetwear|fashion|jewel(ry|lery))\b/,
    lines: [
      "A brand, love it. Getting people to wear your stuff is a big deal.",
      "Clothing is such a fun one to build.",
    ],
  },
  {
    pattern: /\b(food|bbq|bak(e|ing)|cook(ing)?|lemonade|snacks?|candy|coffee|drinks?|catering)\b/,
    lines: ["Okay, a food business? Now I'm hungry.", "Food is a great business. Everybody eats!"],
  },
  {
    pattern: /\b(youtube|tiktok|content|instagram|podcast|stream(ing)?|channel|videos?|creator)\b/,
    lines: [
      "A creator! Building an audience is a real skill.",
      "Content is huge right now. That's a great place to start.",
    ],
  },
  {
    pattern: /\b(design|art|draw(ing)?|photo(graphy|s)?|edit(ing)?|graphics?|music|beats?|film)\b/,
    lines: [
      "Creative work, love it. Turning a talent into a business is the dream.",
      "That's such a cool skill to build around.",
    ],
  },
  {
    pattern:
      /\b(resell(ing)?|flip(ping)?|sneakers?|shop|store|etsy|ebay|amazon|dropship(ping)?|e-?commerce)\b/,
    lines: [
      "Selling online? Nice, that's a great way to learn the money side of business.",
      "Love a good store. Every sale teaches you something.",
    ],
  },
  {
    pattern:
      /\b(lawn|mow(ing)?|detail(ing)?|car wash|tutor(ing)?|babysit(ting)?|cleaning|pet|dog walk(ing)?|service)\b/,
    lines: [
      "A service business is one of the best ways to start. Real customers, real money.",
      "That's awesome. Helping people and getting paid for it.",
    ],
  },
  {
    pattern: /\b(non-?profit|charity|ministry|church|faith|mission|volunteer(ing)?|community)\b/,
    lines: [
      "I love that you're building something that helps people.",
      "That's a project with real purpose. Love it.",
    ],
  },
];

const PROJECT_FALLBACK = [
  "That sounds really cool!",
  "Oh nice, that's awesome.",
  "Love that, sounds like a great project.",
];
const CHALLENGE_QUESTIONS = [
  "What's the hardest part about it right now?",
  "What's been the toughest part so far?",
  "What's one thing you're stuck on or want to get better at with it?",
];
const NO_PROJECT_LINES = [
  "No worries at all! Lots of members join before they've started anything, and this is a great place to find that first idea.",
  "That's totally fine. Plenty of people here started with zero ideas and found one by talking with other members.",
];
const INTEREST_QUESTIONS = [
  "What kind of stuff are you into? Anything you'd love to build someday?",
  "What are you into outside of school? Ideas usually start there.",
];

const CHALLENGE_TOPICS: Topic[] = [
  {
    pattern: /\b(money|fund(ing|s)?|cash|invest(ors?|ment)?|afford|budget|capital|pric(e|es|ing))\b/,
    lines: [
      "Money is a tough one, and you're not alone. Our pitch competitions and coaches can help with that.",
    ],
  },
  {
    pattern:
      /\b(customers?|clients?|market(ing)?|sales?|sell(ing)?|followers|views|audience|promot(e|ing)|ads?|grow(ing|th)?)\b/,
    lines: [
      "Getting people to notice you is the hardest part for most founders. Our coaches love helping with marketing.",
    ],
  },
  {
    pattern:
      /\b(time|school|busy|homework|sports|balanc(e|ing)|motivat(ed|ion)|consisten(t|cy)|procrastinat(e|ing))\b/,
    lines: ["Balancing it all with school is real. Building alongside people who get it helps a lot."],
  },
  {
    pattern: /\b(ideas?|start(ing)?|where to begin|stuck|lost|confus(ed|ing)|don'?t know how)\b/,
    lines: [
      "Feeling stuck is normal. That's actually why Ventrio exists: so you have people to figure it out with.",
    ],
  },
];
const CHALLENGE_FALLBACK = [
  "That makes total sense. Every founder hits that at some point.",
  "Totally get that. You'll find a lot of people here who've been there.",
];
const INTEREST_FALLBACK = [
  "That's a great place to start. The best businesses usually come from stuff you already love.",
];
const GOAL_QUESTIONS = [
  "Last question: what are you hoping to get out of Ventrio?",
  "Last thing: what are you hoping to get out of being here?",
];

const GOAL_TOPICS: Topic[] = [
  {
    pattern: /\b(faith|god|jesus|christ|pray(er)?|church|bible)\b/,
    lines: ["Love that. Faith is a big part of what we do here."],
  },
  {
    pattern: /\b(friends?|people|network(ing)?|connect(ions?)?|community|team|partners?|co-?founders?)\b/,
    lines: ["You'll meet a lot of great people here, for sure."],
  },
  {
    pattern:
      /\b(learn(ing)?|skills?|knowledge|grow(th)?|better|improve|mentors?|coach(es|ing)?|advice|help)\b/,
    lines: ["You're in the right place. Between the Academy and our coaches, there's a lot to learn."],
  },
  {
    pattern: /\b(compet(e|ition|itions)|pitch(es|ing)?|win(ning)?|prizes?)\b/,
    lines: ["Then you'll love our pitch competitions."],
  },
  {
    pattern: /\b(money|rich|income|profit|revenue|successful|success)\b/,
    lines: ["We can definitely help you build something that makes money, and that matters beyond it."],
  },
];
const GOAL_FALLBACK = ["That's awesome. I think you'll fit right in."];

function topicLine(text: string, topics: Topic[], fallback: readonly string[], pick: Pick): string {
  const topic = topics.find((item) => item.pattern.test(text));

  return pick(topic ? topic.lines : fallback);
}

export function welcomeReply(stage: WelcomeStage, raw: string, pick: Pick = randomPick): WelcomeReply {
  const text = clean(raw);

  if (!text || GREETING.test(text)) {
    const question =
      stage === 0
        ? "So, are you working on any projects right now?"
        : stage === 1
          ? pick(CHALLENGE_QUESTIONS)
          : pick(GOAL_QUESTIONS);

    return { messages: [`Hey! ${question}`], next: stage, finish: false };
  }

  if (stage === 0) {
    if (NO_PROJECT.test(text)) {
      return { messages: [pick(NO_PROJECT_LINES), pick(INTEREST_QUESTIONS)], next: 1, finish: false };
    }

    return {
      messages: [topicLine(text, PROJECT_TOPICS, PROJECT_FALLBACK, pick), pick(CHALLENGE_QUESTIONS)],
      next: 1,
      finish: false,
    };
  }

  if (stage === 1) {
    const challenge = CHALLENGE_TOPICS.find((item) => item.pattern.test(text));
    const line = challenge
      ? pick(challenge.lines)
      : topicLine(text, PROJECT_TOPICS, [...CHALLENGE_FALLBACK, ...INTEREST_FALLBACK], pick);

    return { messages: [line, pick(GOAL_QUESTIONS)], next: 2, finish: false };
  }

  return { messages: [topicLine(text, GOAL_TOPICS, GOAL_FALLBACK, pick), FINAL_LINE], next: 2, finish: true };
}

export type WelcomeLinks = { siteUrl: string; infoChannelUrl: string; infoChannelId: string };

export function welcomeEmbed({ siteUrl, infoChannelId }: WelcomeLinks) {
  return {
    color: 0xd4af6b,
    title: "Welcome to Ventrio",
    description:
      "Ventrio is where young entrepreneurs ages 13–19 learn business, test ideas, compete and grow in faith, together. Here's how to get started:",
    fields: [
      {
        name: "📰 Read the news",
        value: `Announcements, rules and server info live in <#${infoChannelId}>.`,
      },
      {
        name: "🌐 Build your profile",
        value: `Sign in with Discord at ${siteUrl.replace(/^https?:\/\//, "")} to show off your projects.`,
      },
      { name: "📚 Academy", value: "Free lessons on ideas, marketing, money and pitching.", inline: true },
      { name: "📅 Events", value: "Workshops, coaching calls and meetups.", inline: true },
      { name: "🏆 Competitions", value: "Pitch your idea and win prizes.", inline: true },
      { name: "🤝 Coaching", value: "Get 1:1 help from Ventrio coaches.", inline: true },
      { name: "🙏 Faith", value: "Build with purpose, alongside people who share it.", inline: true },
    ],
    footer: { text: "Ventrio · Build Better Together." },
  };
}

export function welcomeButtons({ siteUrl, infoChannelUrl }: WelcomeLinks) {
  return [
    { label: "Visit the website", url: siteUrl },
    { label: "View #info", url: infoChannelUrl },
    { label: "Academy", url: `${siteUrl}/academy` },
    { label: "Events", url: `${siteUrl}/events` },
  ];
}
