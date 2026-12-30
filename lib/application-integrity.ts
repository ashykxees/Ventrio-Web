import { z } from "zod";

// Typing data the /careers form records for each long answer, keyed by question name.
// It's sent by the applicant's browser, so it's a review aid, never proof on its own.
export const answerTelemetrySchema = z.object({
  activeMs: z.number().int().min(0).max(86_400_000),
  typedChars: z.number().int().min(0).max(1_000_000),
  pastes: z.array(z.string().max(3000)).max(30),
  leaves: z.number().int().min(0).max(1000),
});

export const integritySchema = z.object({
  totalMs: z
    .number()
    .int()
    .min(0)
    .max(30 * 86_400_000),
  answers: z.record(z.string().max(40), answerTelemetrySchema),
});

export type AnswerTelemetry = z.infer<typeof answerTelemetrySchema>;
export type ApplicationIntegrity = z.infer<typeof integritySchema>;

export function parseIntegrity(raw: unknown): ApplicationIntegrity | null {
  if (typeof raw !== "string" || raw === "") {
    return null;
  }

  try {
    const parsed = integritySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export type SentenceSource = "typed" | "pasted" | "mixed";

export type Sentence = { text: string; source: SentenceSource };

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim();

const wordsOf = (text: string) =>
  normalize(text)
    .replace(/[^\p{L}\p{N}']+/gu, " ")
    .split(" ")
    .filter(Boolean);

/** Splits an answer into sentences, keeping line breaks as their own boundaries. */
export function splitSentences(text: string): string[] {
  return text
    .split(/\n+/)
    .flatMap((line) => line.match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g) ?? [])
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/**
 * Marks each sentence as typed, pasted or mixed by how many of its words appear in runs of
 * three or more inside something the applicant pasted. Tolerates small edits after pasting.
 */
export function classifySentences(answer: string, pastes: string[]): Sentence[] {
  const pasted = pastes.map((paste) => ` ${wordsOf(paste).join(" ")} `).filter((paste) => paste.trim());

  return splitSentences(answer).map((text) => {
    const words = wordsOf(text);

    if (pasted.length === 0 || words.length === 0) {
      return { text, source: "typed" };
    }

    const run = Math.min(3, words.length);
    const covered = new Array<boolean>(words.length).fill(false);

    for (let i = 0; i + run <= words.length; i++) {
      const window = ` ${words.slice(i, i + run).join(" ")} `;

      if (pasted.some((paste) => paste.includes(window))) {
        covered.fill(true, i, i + run);
      }
    }

    const coverage = covered.filter(Boolean).length / words.length;
    return { text, source: coverage >= 0.8 ? "pasted" : coverage >= 0.25 ? "mixed" : "typed" };
  });
}

/** Share of the answer's characters that sit in pasted sentences (mixed counts as half). */
export function pastedShare(sentences: Sentence[]): number {
  const total = sentences.reduce((sum, sentence) => sum + sentence.text.length, 0);

  if (total === 0) {
    return 0;
  }

  const pasted = sentences.reduce(
    (sum, sentence) =>
      sum + (sentence.source === "pasted" ? 1 : sentence.source === "mixed" ? 0.5 : 0) * sentence.text.length,
    0,
  );

  return pasted / total;
}

// Words and phrases chatbots lean on far more than teenagers writing an application do.
const AI_PHRASES = [
  "delve",
  "tapestry",
  "moreover",
  "furthermore",
  "additionally",
  "in conclusion",
  "in summary",
  "overall,",
  "foster",
  "leverage",
  "leveraging",
  "navigate",
  "navigating",
  "holistic",
  "pivotal",
  "seamless",
  "seamlessly",
  "robust",
  "it's important to note",
  "it is important to note",
  "embark",
  "landscape",
  "realm",
  "testament",
  "multifaceted",
  "resonate",
  "resonates",
  "underscore",
  "empower",
  "empowering",
  "cultivate",
  "invaluable",
  "nuanced",
  "dynamic",
  "ever-evolving",
  "actionable insights",
  "i am passionate about",
  "i'm passionate about",
  "not only",
  "align with",
  "aligns with",
  "strive",
  "showcase",
  "elevate",
];

const CONTRACTION = /\b\w+'(s|t|re|ve|ll|d|m)\b/i;

export type TextSignals = { score: number; reasons: string[] };

/** Scores writing patterns alone, 0–1. Works on any answer, including ones with no typing data. */
export function textSignals(answer: string): TextSignals {
  const reasons: string[] = [];
  const parts: number[] = [];
  const text = normalize(answer);
  const words = wordsOf(answer);

  if (words.length < 15) {
    return { score: 0, reasons };
  }

  const phrases = AI_PHRASES.filter((phrase) =>
    new RegExp(`(^|[^a-z])${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(text),
  );

  if (phrases.length > 0) {
    parts.push(Math.min(0.85, 1 - 0.72 ** phrases.length));
    reasons.push(
      `Uses typical AI wording: ${phrases
        .slice(0, 5)
        .map((phrase) => `"${phrase.replace(/,$/, "")}"`)
        .join(", ")}`,
    );
  }

  const dashes = (answer.match(/\u2014/g) ?? []).length;

  if (dashes > 0) {
    parts.push(Math.min(0.45, 0.25 * dashes));
    reasons.push(`${dashes} long dash${dashes === 1 ? "" : "es"} (—), which keyboards don't type by default`);
  }

  if (/\*\*[^*]+\*\*|^\s*#{1,3}\s|^\s*[-•]\s+\S.*\n\s*[-•]\s+/m.test(answer)) {
    parts.push(0.4);
    reasons.push("Chatbot-style formatting (bold markers, headings or bullet lists)");
  }

  const lengths = splitSentences(answer).map((sentence) => wordsOf(sentence).length);

  if (lengths.length >= 5) {
    const mean = lengths.reduce((sum, length) => sum + length, 0) / lengths.length;
    const spread =
      Math.sqrt(lengths.reduce((sum, length) => sum + (length - mean) ** 2, 0) / lengths.length) / mean;

    if (spread < 0.3 && mean >= 12) {
      parts.push(0.35);
      reasons.push("Sentences are all a similar, polished length");
    }
  }

  if (words.length >= 80 && !CONTRACTION.test(answer.replace(/\u2019/g, "'"))) {
    parts.push(0.15);
    reasons.push('No contractions (like "I\'m" or "don\'t") in a long answer');
  }

  return { score: 1 - parts.reduce((left, part) => left * (1 - part), 1), reasons };
}

export type AnswerAnalysis = {
  sentences: Sentence[];
  /** 0–100 estimate that the answer was written with AI. */
  aiPercent: number;
  pastedPercent: number;
  activeMs: number | null;
  leaves: number;
  reasons: string[];
};

export function analyzeAnswer(answer: string, telemetry: AnswerTelemetry | undefined): AnswerAnalysis {
  const text = textSignals(answer);
  const reasons = [...text.reasons];

  if (!telemetry) {
    return {
      sentences: splitSentences(answer).map((sentence) => ({ text: sentence, source: "typed" })),
      aiPercent: Math.round(text.score * 85),
      pastedPercent: 0,
      activeMs: null,
      leaves: 0,
      reasons,
    };
  }

  const sentences = classifySentences(answer, telemetry.pastes);
  const pasted = pastedShare(sentences);
  const typedLength = Math.round(answer.length * (1 - pasted));
  let anomaly = 0;

  if (pasted > 0) {
    reasons.unshift(`${Math.round(pasted * 100)}% of the text was pasted in`);
  }

  if (typedLength >= 60) {
    const coverage = telemetry.typedChars / typedLength;
    const perMinute = typedLength / Math.max(telemetry.activeMs / 60_000, 1 / 60);

    if (coverage < 0.5) {
      anomaly = Math.max(anomaly, 1 - coverage / 0.5);
      reasons.push(
        "Much of the text appeared without being typed or pasted (autofill, drag-and-drop or an extension)",
      );
    }

    if (perMinute > 450) {
      anomaly = Math.max(anomaly, Math.min(1, (perMinute - 450) / 450));
      reasons.push(
        `Typed at about ${Math.round(perMinute / 5)} words per minute, faster than most people type`,
      );
    }
  }

  if (telemetry.leaves > 0) {
    reasons.push(
      `Left the page ${telemetry.leaves} time${telemetry.leaves === 1 ? "" : "s"} while answering`,
    );
  }

  const leaves = Math.min(1, telemetry.leaves / 3);
  const score = 1 - (1 - 0.9 * pasted) * (1 - 0.6 * anomaly) * (1 - 0.3 * leaves) * (1 - 0.7 * text.score);

  return {
    sentences,
    aiPercent: Math.round(score * 100),
    pastedPercent: Math.round(pasted * 100),
    activeMs: telemetry.activeMs,
    leaves: telemetry.leaves,
    reasons,
  };
}

export type ApplicationAnalysis = {
  answers: Record<string, AnswerAnalysis>;
  aiPercent: number;
  pastedPercent: number;
  totalMs: number | null;
  hasTelemetry: boolean;
};

/** Combines answers into one estimate, weighting longer answers more. */
export function analyzeApplication(
  answers: { name: string; value: string }[],
  integrity: ApplicationIntegrity | null,
): ApplicationAnalysis {
  const results: Record<string, AnswerAnalysis> = {};
  let weight = 0;
  let ai = 0;
  let pasted = 0;

  for (const answer of answers) {
    const result = analyzeAnswer(answer.value, integrity?.answers[answer.name]);
    results[answer.name] = result;
    weight += answer.value.length;
    ai += result.aiPercent * answer.value.length;
    pasted += result.pastedPercent * answer.value.length;
  }

  return {
    answers: results,
    aiPercent: weight ? Math.round(ai / weight) : 0,
    pastedPercent: weight ? Math.round(pasted / weight) : 0,
    totalMs: integrity?.totalMs ?? null,
    hasTelemetry: integrity !== null,
  };
}

export function aiBand(percent: number): { label: string; tone: "green" | "gold" | "red" } {
  if (percent >= 60) {
    return { label: "Likely AI", tone: "red" };
  }

  if (percent >= 30) {
    return { label: "Mixed, review closely", tone: "gold" };
  }

  return { label: "Likely human", tone: "green" };
}

export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);

  if (seconds < 60) {
    return `${seconds}s`;
  }

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return `${minutes}m ${seconds % 60}s`;
  }

  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
