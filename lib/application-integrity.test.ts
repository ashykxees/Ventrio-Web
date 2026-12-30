import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analyzeAnswer,
  analyzeApplication,
  classifySentences,
  parseIntegrity,
  splitSentences,
  textSignals,
} from "./application-integrity.ts";

const human =
  "I ran a lemonade stand that turned into a small snack business at school. I messed up pricing at first and lost money. Then I asked my friends what they'd pay and fixed it. Now I'm saving up for a better cart.";

const chatbot =
  "Moreover, I am passionate about empowering young entrepreneurs to navigate the dynamic business landscape. Furthermore, my multifaceted experience allows me to foster growth and deliver actionable insights. Additionally, I strive to cultivate a holistic approach that aligns with Ventrio's values — ensuring every member can elevate their vision.";

test("splitSentences keeps punctuation and line breaks", () => {
  assert.deepEqual(splitSentences("Hi there. How are you?\nGood!"), ["Hi there.", "How are you?", "Good!"]);
  assert.deepEqual(splitSentences("No ending punctuation"), ["No ending punctuation"]);
});

test("classifySentences marks pasted, mixed and typed sentences", () => {
  const answer =
    "I typed this myself. This whole sentence came from somewhere else. I changed most words but kept came from somewhere.";
  const result = classifySentences(answer, ["This whole sentence came from somewhere else."]);
  assert.deepEqual(
    result.map((sentence) => sentence.source),
    ["typed", "pasted", "mixed"],
  );
});

test("classifySentences tolerates small edits after pasting", () => {
  const result = classifySentences("Business is about serving people well and building trust.", [
    "Business is about serving people well, and building lasting trust.",
  ]);
  assert.equal(result[0].source, "pasted");
});

test("textSignals flags chatbot wording but not casual writing", () => {
  assert.equal(textSignals(human).score, 0);
  const signals = textSignals(chatbot);
  assert.ok(signals.score > 0.7, String(signals.score));
  assert.ok(signals.reasons.some((reason) => reason.includes("moreover")));
});

test("analyzeAnswer combines paste share, speed and wording", () => {
  const typed = analyzeAnswer(human, {
    activeMs: 120_000,
    typedChars: human.length + 10,
    pastes: [],
    leaves: 0,
  });
  assert.ok(typed.aiPercent < 30, String(typed.aiPercent));
  assert.equal(typed.pastedPercent, 0);

  const pasted = analyzeAnswer(chatbot, { activeMs: 4_000, typedChars: 0, pastes: [chatbot], leaves: 2 });
  assert.ok(pasted.aiPercent >= 90, String(pasted.aiPercent));
  assert.equal(pasted.pastedPercent, 100);
  assert.ok(pasted.reasons[0].startsWith("100% of the text was pasted"));

  const injected = analyzeAnswer(human, { activeMs: 3_000, typedChars: 5, pastes: [], leaves: 0 });
  assert.ok(injected.aiPercent >= 50, String(injected.aiPercent));
});

test("analyzeApplication works without typing data and weights by length", () => {
  const result = analyzeApplication(
    [
      { name: "experience", value: human },
      { name: "motivation", value: chatbot },
    ],
    null,
  );
  assert.equal(result.hasTelemetry, false);
  assert.equal(result.answers.experience.activeMs, null);
  assert.ok(result.aiPercent > 20 && result.aiPercent < 70, String(result.aiPercent));
});

test("parseIntegrity rejects malformed data", () => {
  assert.equal(parseIntegrity(""), null);
  assert.equal(parseIntegrity("{not json"), null);
  assert.equal(parseIntegrity(JSON.stringify({ totalMs: -1, answers: {} })), null);
  assert.deepEqual(parseIntegrity(JSON.stringify({ totalMs: 5, answers: {} })), { totalMs: 5, answers: {} });
});
