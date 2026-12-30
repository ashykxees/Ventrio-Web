import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AnswerStats,
  AnswerWithSources,
  IntegrityOverview,
  SourceLegend,
} from "@/components/admin/ApplicationIntegrity";
import { ApplicationReviewForm } from "@/components/admin/ApplicationReviewForm";
import { Badge } from "@/components/ui";
import { reviewCoachApplication } from "@/app/actions/careers";
import {
  APPLICATION_POSITIONS,
  APPLICATION_STATUSES,
  APPLICATION_TONE,
  CAREER_TRACKS,
  TRACK_FORMS,
  getCalendlyUrl,
  parseTrack,
} from "@/lib/careers";
import { analyzeApplication, parseIntegrity } from "@/lib/application-integrity";
import { labelFor } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export default async function AdminApplicationPage(props: PageProps<"/admin/applications/[id]">) {
  const { id } = await props.params;
  const application = await prisma.coachApplication.findUnique({ where: { id } });

  if (!application) {
    notFound();
  }

  const form = TRACK_FORMS[parseTrack(application.track)];
  const answers = [...form.experience, ...form.secondStep].map((question) => ({
    name: question.name,
    label: question.label,
    value: application[question.name as keyof typeof application] as string,
  }));
  const analysis = analyzeApplication(answers, parseIntegrity(application.integrity));

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-8">
        <div>
          <Link
            href="/admin/applications"
            className="text-sm text-muted hover:text-accent"
          >
            ← Applications
          </Link>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-xl font-semibold text-white">@{application.discordUsername}</h1>
            <Badge tone={APPLICATION_TONE[application.status]}>
              {labelFor(APPLICATION_STATUSES, application.status)}
            </Badge>
          </div>
          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Team</dt>
              <dd className="text-cream">{labelFor(CAREER_TRACKS, application.track)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Position</dt>
              <dd className="text-cream">{labelFor(APPLICATION_POSITIONS, application.position)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Email</dt>
              <dd>
                <a
                  href={`mailto:${application.email}`}
                  className="text-accent hover:text-cream"
                >
                  {application.email}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Discord user ID</dt>
              <dd className="text-cream">{application.discordId}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Submitted</dt>
              <dd className="text-cream">{application.createdAt.toLocaleString("en-US")}</dd>
            </div>
          </dl>
        </div>

        <IntegrityOverview
          analysis={analysis}
          labels={Object.fromEntries(answers.map((answer) => [answer.name, answer.label]))}
        />

        {analysis.hasTelemetry && <SourceLegend />}

        <dl className="space-y-6">
          {answers.map((answer) => (
            <div
              key={answer.name}
              id={`answer-${answer.name}`}
              className="card scroll-mt-24 p-5"
            >
              <dt className="text-sm font-medium text-cream">{answer.label}</dt>
              <dd className="mt-2">
                <AnswerStats analysis={analysis.answers[answer.name]} />
              </dd>
              <dd className="mt-3 text-sm leading-relaxed text-muted">
                <AnswerWithSources
                  text={answer.value}
                  analysis={analysis.answers[answer.name]}
                />
              </dd>
            </div>
          ))}
          {application.links && (
            <div className="card p-5">
              <dt className="text-sm font-medium text-cream">Links</dt>
              <dd className="mt-2 space-y-1 text-sm">
                {application.links
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((link) => (
                    <a
                      key={link}
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="block break-all text-accent hover:text-cream"
                    >
                      {link}
                    </a>
                  ))}
              </dd>
            </div>
          )}
        </dl>
      </div>

      <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-24">
        <h2 className="font-display text-base font-semibold text-white">Review</h2>
        <p className="text-xs leading-relaxed text-muted">
          Setting the status to <span className="text-cream">Interview</span> shows the applicant a button to
          book through{" "}
          <a
            href={getCalendlyUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:text-cream"
          >
            Calendly
          </a>{" "}
          on /careers.
        </p>
        <ApplicationReviewForm
          status={application.status}
          adminNotes={application.adminNotes}
          action={reviewCoachApplication.bind(null, application.id)}
        />
      </aside>
    </div>
  );
}
