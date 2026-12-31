import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FINAL_LINE,
  memberIdFromTopic,
  openingLine,
  stageFromBotText,
  welcomeButtons,
  welcomeChannelName,
  welcomeEmbed,
  welcomeReply,
  welcomeTopic,
} from "./welcome.js";

const first = (options) => options[0];

test("welcomeChannelName makes a Discord-safe name", () => {
  assert.equal(welcomeChannelName("Jake.317"), "welcome-jake-317");
  assert.equal(welcomeChannelName("__Cool_Kid__"), "welcome-__cool_kid__");
  assert.equal(welcomeChannelName("😀😀"), "welcome-member");
});

test("the member ID round-trips through the channel topic", () => {
  assert.equal(memberIdFromTopic(welcomeTopic("jake (the) dev", "1234")), "1234");
  assert.equal(memberIdFromTopic("Some other channel"), null);
  assert.equal(memberIdFromTopic(null), null);
});

test("openingLine mentions the member", () => {
  assert.equal(
    openingLine("42"),
    "Hey <@42>! Welcome to Ventrio, do you have any projects you're currently working on?",
  );
});

test("greetings re-ask without moving on", () => {
  const reply = welcomeReply(0, "hey!", first);
  assert.equal(reply.next, 0);
  assert.match(reply.messages[0], /projects/);
});

test("a greeting after the no-project path doesn't ask about project challenges", () => {
  const reply = welcomeReply(1, "thanks", first);
  assert.equal(reply.next, 1);
  assert.doesNotMatch(reply.messages[0], /hardest|toughest|stuck/);
});

test("project answers react to the topic and ask a follow-up", () => {
  const reply = welcomeReply(0, "I'm making a clothing brand with my friend", first);
  assert.equal(reply.next, 1);
  assert.match(reply.messages[0], /brand/i);
  assert.match(reply.messages[1], /hardest part/);
});

test("no project yet is handled kindly", () => {
  const reply = welcomeReply(0, "nah not yet", first);
  assert.equal(reply.next, 1);
  assert.match(reply.messages[0], /No worries/);
});

test("challenge answers lead to the last question", () => {
  const reply = welcomeReply(1, "getting customers honestly", first);
  assert.equal(reply.next, 2);
  assert.match(reply.messages[0], /marketing/);
  assert.match(reply.messages[1], /Last question/);
});

test("goal answer finishes the conversation with the final line", () => {
  const reply = welcomeReply(2, "learn how to grow my business", first);
  assert.equal(reply.finish, true);
  assert.equal(reply.messages.at(-1), FINAL_LINE);
});

test("the stage can be recovered from the bot's last question", () => {
  assert.equal(stageFromBotText(openingLine("1")), 0);
  for (const [stage, answer] of [
    [0, "hi"],
    [0, "I sell sneakers"],
    [0, "nope"],
    [1, "ok"],
    [1, "money"],
    [2, "hey"],
    [2, "friends"],
  ]) {
    const reply = welcomeReply(stage, answer, first);
    assert.equal(stageFromBotText(reply.messages.at(-1)), reply.finish ? "done" : reply.next, answer);
  }
  assert.equal(stageFromBotText("That sounds really cool!"), null);
});

test("embed and buttons link to the site and #info", () => {
  const links = {
    siteUrl: "https://ventrio.xyz",
    infoChannelId: "9",
    infoChannelUrl: "https://discord.com/channels/1/9",
  };
  assert.match(JSON.stringify(welcomeEmbed(links)), /<#9>/);
  assert.deepEqual(welcomeButtons(links), [
    { label: "Visit the website", url: "https://ventrio.xyz" },
    { label: "View #info", url: "https://discord.com/channels/1/9" },
  ]);
});
