"use client";

import { useActionState, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent } from "react";
import { Check } from "lucide-react";
import type { ApplicationState } from "@/app/actions/careers";
import type { AnswerTelemetry } from "@/lib/application-integrity";
import { TRACK_FORMS, type ApplicationQuestion, type CareerTrack } from "@/lib/careers";
import { Notice } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

type Props = {
  track: CareerTrack;
  discordUsername: string;
  action: (prev: ApplicationState, formData: FormData) => Promise<ApplicationState>;
};

function FieldError({ name, error }: { name: string; error?: string }) {
  if (!error) {
    return null;
  }

  return (
    <p
      id={`${name}-error`}
      className="mt-1.5 text-sm text-red-300"
    >
      {error}
    </p>
  );
}

type Tracking = {
  onFocus: () => void;
  onBlur: () => void;
  onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => void;
  onDrop: (event: DragEvent<HTMLTextAreaElement>) => void;
  onInput: (event: FormEvent<HTMLTextAreaElement>) => void;
};

type Tracker = {
  startedAt: number;
  answers: Record<string, AnswerTelemetry & { focusedAt: number | null }>;
};

const TYPED_INPUT = new Set(["insertText", "insertCompositionText", "insertLineBreak"]);

// Records how long each answer is worked on and what was pasted, for the admin review page.
function useAnswerTracking() {
  const tracker = useRef<Tracker | null>(null);
  const field = useRef<HTMLInputElement>(null);

  const entry = (name: string) => {
    tracker.current ??= { startedAt: Date.now(), answers: {} };
    tracker.current.answers[name] ??= { activeMs: 0, typedChars: 0, pastes: [], leaves: 0, focusedAt: null };
    return tracker.current.answers[name];
  };

  const sync = () => {
    if (!tracker.current || !field.current) {
      return;
    }

    const answers = Object.fromEntries(
      Object.entries(tracker.current.answers).map(([name, { activeMs, typedChars, pastes, leaves }]) => [
        name,
        { activeMs, typedChars, pastes, leaves },
      ]),
    );

    field.current.value = JSON.stringify({ totalMs: Date.now() - tracker.current.startedAt, answers });
  };

  const addPaste = (name: string, text: string) => {
    const answer = entry(name);

    if (text && answer.pastes.length < 30) {
      answer.pastes.push(text.slice(0, 3000));
      sync();
    }
  };

  const track = (name: string): Tracking => ({
    onFocus: () => {
      entry(name).focusedAt = Date.now();
    },
    onBlur: () => {
      const answer = entry(name);

      if (answer.focusedAt) {
        answer.activeMs += Date.now() - answer.focusedAt;
        answer.focusedAt = null;
      }

      // Losing focus to another tab or app (not another field) counts as leaving the page.
      if (!document.hasFocus()) {
        answer.leaves += 1;
      }

      sync();
    },
    onPaste: (event) => addPaste(name, event.clipboardData.getData("text")),
    onDrop: (event) => addPaste(name, event.dataTransfer.getData("text")),
    onInput: (event) => {
      const input = event.nativeEvent as InputEvent;

      if (TYPED_INPUT.has(input.inputType)) {
        entry(name).typedChars += input.data?.length ?? 1;
      }
    },
  });

  return { field, track };
}

function Question({
  question,
  error,
  value,
  tracking,
}: {
  question: ApplicationQuestion;
  error?: string;
  value?: string;
  tracking: Tracking;
}) {
  const hintId = question.hint ? `${question.name}-hint` : undefined;

  return (
    <div>
      <label
        htmlFor={question.name}
        className="field-label leading-relaxed"
      >
        {question.label}
        {question.required && <span className="text-accent"> *</span>}
      </label>
      {question.hint && (
        <p
          id={hintId}
          className="mb-2 text-xs text-muted"
        >
          {question.hint}
        </p>
      )}
      <textarea
        id={question.name}
        name={question.name}
        rows={question.rows ?? 5}
        required={question.required}
        minLength={question.rows === 3 ? 5 : 30}
        maxLength={3000}
        defaultValue={value ?? ""}
        className="field-input"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${question.name}-error` : hintId}
        {...tracking}
      />
      <FieldError
        name={question.name}
        error={error}
      />
    </div>
  );
}

export function CoachApplicationForm({ track, discordUsername, action }: Props) {
  const form = TRACK_FORMS[track];
  const steps = [
    { title: "Applicant information", fields: ["email", "position"] },
    { title: "Experience & skills", fields: form.experience.map((question) => question.name) },
    {
      title: form.secondStepTitle,
      fields: [
        ...form.secondStep.map((question) => question.name),
        "links",
        ...form.agreements.map((agreement) => agreement.name),
      ],
    },
  ];
  const [state, formAction] = useActionState(action, null);
  const { field: integrityField, track: trackAnswer } = useAnswerTracking();
  const [step, setStep] = useState(0);
  const stepRefs = useRef<(HTMLFieldSetElement | null)[]>([]);
  const errors = state?.errors ?? {};
  const values = state?.values ?? {};

  // Jump to the first step that has a server-side error (derived state, updated during render).
  const [seenState, setSeenState] = useState(state);

  if (state !== seenState) {
    setSeenState(state);

    const firstStep = steps.findIndex((item) => item.fields.some((field) => state?.errors?.[field]));

    if (firstStep >= 0) {
      setStep(firstStep);
    }
  }

  const goNext = () => {
    const fields = stepRefs.current[step]?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "input, textarea",
    );

    for (const field of Array.from(fields ?? [])) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return;
      }
    }

    setStep((current) => Math.min(current + 1, steps.length - 1));
    stepRefs.current[0]?.closest("form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <form
      action={formAction}
      className="space-y-8"
    >
      <ol
        className="grid grid-cols-3 gap-2"
        aria-label="Application progress"
      >
        {steps.map((item, index) => (
          <li
            key={item.title}
            aria-current={index === step ? "step" : undefined}
          >
            <span className={`block h-1 rounded-full ${index <= step ? "bg-gold" : "bg-line-strong"}`} />
            <span className={`mt-2 block text-xs ${index === step ? "text-cream" : "text-muted"}`}>
              <span className="hidden sm:inline">
                {index + 1}. {item.title}
              </span>
              <span className="sm:hidden">Step {index + 1}</span>
            </span>
          </li>
        ))}
      </ol>
      <input
        ref={integrityField}
        type="hidden"
        name="integrity"
        defaultValue=""
      />
      <p className="text-xs text-muted">
        To keep applications fair, we note how long each answer takes and whether text was typed or pasted.
      </p>

      <fieldset
        ref={(element) => {
          stepRefs.current[0] = element;
        }}
        className={`space-y-6 ${step === 0 ? "" : "hidden"}`}
      >
        <legend className="font-display text-lg font-semibold text-cream">Applicant information</legend>

        <div>
          <label
            htmlFor="discordUsername"
            className="field-label"
          >
            Discord Username
          </label>
          <input
            id="discordUsername"
            value={`@${discordUsername}`}
            readOnly
            disabled
            className="field-input cursor-not-allowed opacity-70"
            aria-describedby="discordUsername-hint"
          />
          <p
            id="discordUsername-hint"
            className="mt-1.5 text-xs text-muted"
          >
            From your Discord sign-in. This can&apos;t be edited.
          </p>
        </div>

        <div>
          <label
            htmlFor="email"
            className="field-label"
          >
            Email Address <span className="text-accent">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            maxLength={200}
            autoComplete="email"
            defaultValue={values.email ?? ""}
            className="field-input"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-error" : "email-hint"}
          />
          {errors.email ? (
            <FieldError
              name="email"
              error={errors.email}
            />
          ) : (
            <p
              id="email-hint"
              className="mt-1.5 text-xs text-muted"
            >
              We&apos;ll only use this for recruitment-related communication.
            </p>
          )}
        </div>

        {form.positions.length === 1 ? (
          <div>
            <p className="field-label">Position</p>
            <p className="rounded-lg border border-gold bg-gold/5 px-4 py-3 text-sm text-cream">
              {form.positions[0].label}
            </p>
            <input
              type="hidden"
              name="position"
              value={form.positions[0].value}
            />
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-labelledby="position-label"
            aria-describedby={errors.position ? "position-error" : undefined}
          >
            <p
              id="position-label"
              className="field-label"
            >
              Which position are you applying for? <span className="text-accent">*</span>
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {form.positions.map((position) => (
                <label
                  key={position.value}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border border-line-strong px-4 py-3 text-sm text-cream transition-colors has-[:checked]:border-gold has-[:checked]:bg-gold/5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-cream"
                >
                  <input
                    type="radio"
                    name="position"
                    value={position.value}
                    defaultChecked={values.position === position.value}
                    required
                    className="h-4 w-4 accent-[#1e2a38]"
                  />
                  {position.label}
                </label>
              ))}
            </div>
            <FieldError
              name="position"
              error={errors.position}
            />
          </div>
        )}
      </fieldset>

      <fieldset
        ref={(element) => {
          stepRefs.current[1] = element;
        }}
        className={`space-y-6 ${step === 1 ? "" : "hidden"}`}
      >
        <legend className="font-display text-lg font-semibold text-cream">Experience & skills</legend>
        {form.experience.map((question) => (
          <Question
            key={question.name}
            question={question}
            error={errors[question.name]}
            value={values[question.name]}
            tracking={trackAnswer(question.name)}
          />
        ))}
      </fieldset>

      <fieldset
        ref={(element) => {
          stepRefs.current[2] = element;
        }}
        className={`space-y-6 ${step === 2 ? "" : "hidden"}`}
      >
        <legend className="font-display text-lg font-semibold text-cream">{form.secondStepTitle}</legend>
        {form.secondStep.map((question) => (
          <Question
            key={question.name}
            question={question}
            error={errors[question.name]}
            value={values[question.name]}
            tracking={trackAnswer(question.name)}
          />
        ))}

        <div>
          <label
            htmlFor="links"
            className="field-label"
          >
            Portfolio, LinkedIn or project links (optional)
          </label>
          <textarea
            id="links"
            name="links"
            rows={2}
            maxLength={500}
            placeholder="https://"
            defaultValue={values.links ?? ""}
            className="field-input"
            aria-invalid={errors.links ? true : undefined}
            aria-describedby={errors.links ? "links-error" : undefined}
          />
          <FieldError
            name="links"
            error={errors.links}
          />
        </div>

        <div className="space-y-3 border-t border-line pt-6">
          {form.agreements.map((agreement) => (
            <div key={agreement.name}>
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-cream">
                <input
                  type="checkbox"
                  name={agreement.name}
                  defaultChecked={values[agreement.name] === "on"}
                  required
                  className="mt-1 h-4 w-4 shrink-0 accent-[#1e2a38]"
                  aria-invalid={errors[agreement.name] ? true : undefined}
                />
                {agreement.label}
              </label>
              <FieldError
                name={agreement.name}
                error={errors[agreement.name]}
              />
            </div>
          ))}
        </div>
      </fieldset>

      {state && !state.ok && <Notice tone="error">{state.message}</Notice>}

      <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-between">
        {step > 0 ? (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setStep((current) => current - 1)}
          >
            Back
          </button>
        ) : (
          <span />
        )}
        {step < steps.length - 1 ? (
          <button
            type="button"
            className="btn btn-gold"
            onClick={goNext}
          >
            Continue
          </button>
        ) : (
          <SubmitButton pendingLabel="Submitting…">
            <Check className="h-4 w-4" />
            Submit application
          </SubmitButton>
        )}
      </div>
    </form>
  );
}
