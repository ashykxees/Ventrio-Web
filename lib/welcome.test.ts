import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FINAL_LINE,
  openingLine,
  welcomeButtons,
  welcomeChannelName,
  welcomeEmbed,
  welcomeReply,
  type Pick,
} from "./welcome.ts";

const first: Pick = (options) => options[0];

test("welcomeChannelName makes a Discord-safe name", () => {
  assert.equal(welcomeChannelName("Jake.317"), "welcome-jake-317");
  assert.equal(welcomeChannelName("__Cool_Kid__"), "welcome-__cool_kid__");
  assert.equal(welcomeChannelName("😀😀"), "welcome-member");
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
  assert.equal(reply.finish, false);
  assert.match(reply.messages[0], /projects/);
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

test("embed and buttons link to the site and #info", () => {
  const links = {
    siteUrl: "https://ventrio.xyz",
    infoChannelId: "9",
    infoChannelUrl: "https://discord.com/channels/1/9",
  };
  assert.match(JSON.stringify(welcomeEmbed(links)), /<#9>/);
  assert.deepEqual(welcomeButtons(links).slice(0, 2), [
    { label: "Visit the website", url: "https://ventrio.xyz" },
    { label: "View #info", url: "https://discord.com/channels/1/9" },
  ]);
});
