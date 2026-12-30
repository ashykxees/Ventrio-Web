import { Clock, ClipboardPaste, LogOut, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui";
import {
  aiBand,
  formatDuration,
  splitSentences,
  type AnswerAnalysis,
  type ApplicationAnalysis,
} from "@/lib/application-integrity";

const SOURCE_STYLES = {
  typed: "",
  pasted:
    "rounded bg-red-400/15 text-cream decoration-red-300/70 underline decoration-dotted underline-offset-4",
  mixed: "rounded bg-gold/15 text-cream decoration-gold/70 underline decoration-dotted underline-offset-4",
};

function Meter({ percent }: { percent: number }) {
  const band = aiBand(percent);
  const color = band.tone === "red" ? "bg-red-400" : band.tone === "gold" ? "bg-gold" : "bg-emerald-400";

  return (
    <div className="h-2 overflow-hidden rounded-full bg-line-strong">
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${Math.max(percent, 2)}%` }}
      />
    </div>
  );
}

export function AiBadge({ percent }: { percent: number }) {
  const band = aiBand(percent);
  return <Badge tone={band.tone}>{`AI ${percent}%`}</Badge>;
}

export function IntegrityOverview({
  analysis,
  labels,
}: {
  analysis: ApplicationAnalysis;
  labels: Record<string, string>;
}) {
  const band = aiBand(analysis.aiPercent);
  const flagged = Object.entries(analysis.answers)
    .filter(([, answer]) => answer.reasons.length > 0)
    .sort(([, left], [, right]) => right.aiPercent - left.aiPercent);
  const timed = Object.values(analysis.answers).filter((answer) => answer.activeMs !== null);
  const writingMs = timed.reduce((sum, answer) => sum + (answer.activeMs ?? 0), 0);
  const leaves = timed.reduce((sum, answer) => sum + answer.leaves, 0);

  return (
    <section
      className="card space-y-5 p-6"
      aria-labelledby="ai-check-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="ai-check-heading"
          className="flex items-center gap-2 font-display text-base font-semibold text-white"
        >
          <Sparkles className="h-4 w-4 text-accent" />
          AI check
        </h2>
        <Badge tone={band.tone}>{band.label}</Badge>
      </div>

      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <span className="font-display text-4xl font-semibold text-white">{analysis.aiPercent}%</span>
          <span className="text-xs text-muted">estimated AI-written</span>
        </div>
        <Meter percent={analysis.aiPercent} />
      </div>

      {analysis.hasTelemetry ? (
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-xl border border-line p-3">
            <dt className="flex items-center gap-1.5 text-xs text-muted">
              <Clock className="h-3.5 w-3.5" /> Time writing
            </dt>
            <dd className="mt-1 text-cream">{formatDuration(writingMs)}</dd>
          </div>
          <div className="rounded-xl border border-line p-3">
            <dt className="flex items-center gap-1.5 text-xs text-muted">
              <ClipboardPaste className="h-3.5 w-3.5" /> Pasted text
            </dt>
            <dd className="mt-1 text-cream">{analysis.pastedPercent}%</dd>
          </div>
          <div className="rounded-xl border border-line p-3">
            <dt className="flex items-center gap-1.5 text-xs text-muted">
              <LogOut className="h-3.5 w-3.5" /> Left the page
            </dt>
            <dd className="mt-1 text-cream">
              {leaves} time{leaves === 1 ? "" : "s"}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="rounded-xl border border-line p-3 text-sm text-muted">
          This application was sent before typing tracking was added, so the estimate only uses writing
          patterns.
        </p>
      )}

      {flagged.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-cream">What stood out</h3>
          <ul className="space-y-3 text-sm">
            {flagged.map(([name, answer]) => (
              <li key={name}>
                <a
                  href={`#answer-${name}`}
                  className="flex items-start justify-between gap-3 text-cream hover:text-accent"
                >
                  <span className="line-clamp-1">{labels[name]}</span>
                  <AiBadge percent={answer.aiPercent} />
                </a>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted">
                  {answer.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted">
          Nothing stood out: answers were typed, at a normal pace, in a natural style.
        </p>
      )}

      <p className="text-xs leading-relaxed text-muted">
        This is an estimate from typing data and writing patterns, not proof. Use it to decide what to ask
        about in the interview, not to reject someone on its own.
      </p>
    </section>
  );
}

export function AnswerStats({ analysis }: { analysis: AnswerAnalysis }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
      {analysis.activeMs !== null && (
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {formatDuration(analysis.activeMs)}
        </span>
      )}
      {analysis.pastedPercent > 0 && (
        <span className="inline-flex items-center gap-1">
          <ClipboardPaste className="h-3.5 w-3.5" />
          {analysis.pastedPercent}% pasted
        </span>
      )}
      <AiBadge percent={analysis.aiPercent} />
    </div>
  );
}

/** The answer text with pasted sentences highlighted, keeping the applicant's paragraphs. */
export function AnswerWithSources({ text, analysis }: { text: string; analysis: AnswerAnalysis }) {
  const paragraphs = text.split(/\n+/).filter((paragraph) => paragraph.trim());
  const ends = paragraphs.map((paragraph, position) =>
    paragraphs.slice(0, position + 1).reduce((sum, item) => sum + splitSentences(item).length, 0),
  );

  return (
    <div className="space-y-3">
      {paragraphs.map((paragraph, position) => (
        <p key={position}>
          {analysis.sentences
            .slice(position === 0 ? 0 : ends[position - 1], ends[position])
            .map((sentence, index) => (
              <span key={index}>
                <span
                  className={SOURCE_STYLES[sentence.source]}
                  title={
                    sentence.source === "typed"
                      ? undefined
                      : sentence.source === "pasted"
                        ? "Pasted"
                        : "Partly pasted"
                  }
                >
                  {sentence.text}
                </span>{" "}
              </span>
            ))}
        </p>
      ))}
    </div>
  );
}

export function SourceLegend() {
  return (
    <div className="flex flex-wrap gap-4 text-xs text-muted">
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm border border-line-strong" /> Typed
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm bg-red-400/40" /> Pasted
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm bg-gold/40" /> Partly pasted
      </span>
    </div>
  );
}
