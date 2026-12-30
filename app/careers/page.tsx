import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, CalendarDays, Check, ExternalLink, Megaphone, Target, Users } from "lucide-react";
import { SignInWithDiscord } from "@/components/AuthButtons";
import { CoachApplicationForm } from "@/components/CoachApplicationForm";
import { Badge, SectionHeading } from "@/components/ui";
import { submitCoachApplication } from "@/app/actions/careers";
import {
  APPLICATION_STATUSES,
  APPLICATION_TONE,
  CAREER_TRACKS,
  type CareerTrack,
  getCalendlyUrl,
  parseTrack,
  reapplyOpensAt,
} from "@/lib/careers";
import { labelFor } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { getCurrentMemberSafe } from "@/lib/session";
import { isDiscordConfigured } from "@/lib/site";
import { Accented, plainText } from "@/components/Accent";

export async function generateMetadata(props: PageProps<"/careers">): Promise<Metadata> {
  const track = parseTrack((await props.searchParams).team);

  return {
    title: plainText(TRACKS[track].heroTitle),
    description: TRACKS[track].heroText,
    // Unlisted: open to anyone with the link, but not linked in navigation or indexed by search engines.
    robots: { index: false, follow: false },
  };
}

const COACH_POSITIONS = [
  {
    icon: Megaphone,
    title: "Marketing Coach",
    intro: "Help members understand and apply:",
    topics: [
      "Marketing fundamentals and strategy",
      "Branding and brand positioning",
      "Social media and content creation",
      "Audience research and customer engagement",
      "Marketing campaigns and growth strategies",
      "Communicating a business's value",
    ],
  },
  {
    icon: Target,
    title: "Business Strategy Coach",
    intro: "Help members understand and apply:",
    topics: [
      "Business idea development and validation",
      "Target customers and market research",
      "Business planning and goal-setting",
      "Pricing, revenue models, and sales strategy",
      "Business growth and decision-making",
      "Identifying challenges and planning next steps",
    ],
  },
];

const OUTREACH_POSITIONS = [
  {
    icon: Megaphone,
    title: "Outreach Team",
    intro: "Help more young entrepreneurs find Ventrio by working on:",
    topics: [
      "Social media content and posting",
      "Short-form video and graphic design",
      "Campaigns for events, workshops and pitch competitions",
      "Reaching out to schools, clubs and youth groups",
      "Welcoming new members and growing the community",
      "Tracking what works and sharing new ideas",
    ],
  },
  {
    icon: Users,
    title: "Who we're looking for",
    intro: "You'll be a great fit if you:",
    topics: [
      "Enjoy creating content or connecting with people",
      "Know your way around social platforms",
      "Work well on a team and meet deadlines",
      "Have ideas for reaching young entrepreneurs",
      "Want to represent faith, business and impact",
      "Are open to feedback and learning new skills",
    ],
  },
];

const COACH_RESPONSIBILITIES = [
  "Prepare and deliver beginner-friendly lessons.",
  "Answer appropriate questions and mentor members.",
  "Provide constructive feedback on business ideas and marketing strategies.",
  "Help members develop practical next steps.",
  "Participate in workshops, networking sessions, and pitch competitions when available.",
  "Share useful resources and coordinate with the Ventrio team.",
  "Represent Ventrio's values of faith, business, impact, honesty, respect, and service.",
];

const COACH_EXPECTATIONS = [
  "Have relevant knowledge, experience, skills, or practical examples to share.",
  "Communicate clearly and explain concepts to beginners.",
  "Be reliable and honor agreed commitments.",
  "Prepare lessons and coaching sessions in advance.",
  "Be honest about the limits of your knowledge.",
  "Never guarantee profits or promise business success.",
  "Give constructive feedback without belittling or discouraging members.",
  "Protect private information and maintain appropriate professional boundaries.",
  "Follow Ventrio's conduct and safeguarding policies.",
  "Respect the fact that the community may include teenagers.",
  "Accept feedback and work collaboratively with the team.",
];

const OUTREACH_RESPONSIBILITIES = [
  "Create and schedule content for Ventrio's social channels.",
  "Promote events, workshops and pitch competitions.",
  "Reach out to schools, clubs, youth groups and partner organizations.",
  "Welcome new members and help grow the Discord community.",
  "Share ideas and results with the Ventrio team.",
  "Represent Ventrio's values of faith, business, impact, honesty, respect, and service.",
];

const OUTREACH_EXPECTATIONS = [
  "Follow Ventrio's brand guidelines and get approval before posting on official channels.",
  "Be reliable and honor agreed commitments.",
  "Communicate clearly and professionally with partners and members.",
  "Promote Ventrio honestly, with no false claims, fake testimonials or promised results.",
  "Protect private information and never share members' details without permission.",
  "Follow Ventrio's conduct and safeguarding policies.",
  "Respect the fact that the community may include teenagers.",
  "Accept feedback and work collaboratively with the team.",
];

const COACH_STATUS_COPY: Record<string, string> = {
  SUBMITTED:
    "Thanks for applying. We review every application carefully. Applicants selected for an interview will receive instructions to book a one-on-one interview.",
  IN_REVIEW: "Your application is being reviewed by the Ventrio team. We'll be in touch.",
  INTERVIEW: "You've been selected for a one-on-one interview. Book a time that works for you below.",
  ACCEPTED: "Welcome to the Ventrio coaching team. We'll reach out with next steps.",
  NOT_SELECTED:
    "Thank you for your interest in coaching at Ventrio. We aren't moving forward with your application at this time.",
};

const OUTREACH_STATUS_COPY: Record<string, string> = {
  ...COACH_STATUS_COPY,
  ACCEPTED: "Welcome to the Ventrio Outreach Team. We'll reach out with next steps.",
  NOT_SELECTED:
    "Thank you for your interest in the Ventrio Outreach Team. We aren't moving forward with your application at this time.",
};

const TRACKS: Record<
  CareerTrack,
  {
    heroTitle: string;
    heroText: string;
    cta: string;
    positionsTitle: string;
    positionsDescription: string;
    positions: typeof COACH_POSITIONS;
    roleTitle: string;
    responsibilities: string[];
    expectationsTitle: string;
    expectations: string[];
    formTitle: string;
    statusCopy: Record<string, string>;
  }
> = {
  COACH: {
    heroTitle: "Become a Ventrio *Coach*",
    heroText:
      "Help shape the next generation of entrepreneurs. Share your knowledge, teach practical skills, and help young people turn their ideas into action.",
    cta: "Apply to Become a Coach",
    positionsTitle: "Two ways to coach",
    positionsDescription: "Apply for either position, or both.",
    positions: COACH_POSITIONS,
    roleTitle: "What coaches do",
    responsibilities: COACH_RESPONSIBILITIES,
    expectationsTitle: "Coach expectations",
    expectations: COACH_EXPECTATIONS,
    formTitle: "Coach application",
    statusCopy: COACH_STATUS_COPY,
  },
  OUTREACH: {
    heroTitle: "Join the Ventrio *Outreach Team*",
    heroText:
      "Help spread the word about Ventrio. Create content, run campaigns, and connect young entrepreneurs with a community that helps them build.",
    cta: "Apply to the Outreach Team",
    positionsTitle: "The Outreach Team",
    positionsDescription:
      "Ventrio's marketing team, made up of creators, communicators and community builders.",
    positions: OUTREACH_POSITIONS,
    roleTitle: "What the Outreach Team does",
    responsibilities: OUTREACH_RESPONSIBILITIES,
    expectationsTitle: "Outreach Team expectations",
    expectations: OUTREACH_EXPECTATIONS,
    formTitle: "Outreach Team application",
    statusCopy: OUTREACH_STATUS_COPY,
  },
};

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li
          key={item}
          className="flex gap-3 text-sm leading-relaxed text-muted"
        >
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          {item}
        </li>
      ))}
    </ul>
  );
}

export default async function CareersPage(props: PageProps<"/careers">) {
  const track = parseTrack((await props.searchParams).team);
  const content = TRACKS[track];
  const careersPath = track === "OUTREACH" ? "/careers?team=outreach" : "/careers";
  const member = await getCurrentMemberSafe();
  const application = member
    ? await prisma.coachApplication.findFirst({
        where: { userId: member.userId, track },
        orderBy: { createdAt: "desc" },
      })
    : null;
  const opensAt = application ? reapplyOpensAt(application) : null;
  // A not-selected applicant gets the form again once the waiting period is over.
  const canReapply = Boolean(opensAt && opensAt <= new Date());

  return (
    <>
      <section className="border-b border-line">
        <div className="container-page py-20 sm:py-28">
          <p className="eyebrow">Careers</p>
          <nav
            aria-label="Teams"
            className="mt-6 inline-flex gap-1 rounded-full border border-line-strong p-1"
          >
            {CAREER_TRACKS.map((option) => (
              <Link
                key={option.value}
                href={option.value === "OUTREACH" ? "/careers?team=outreach" : "/careers"}
                aria-current={option.value === track ? "page" : undefined}
                className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                  option.value === track ? "bg-gold text-charcoal" : "text-muted hover:text-cream"
                }`}
              >
                {option.label}
              </Link>
            ))}
          </nav>
          <h1 className="display mt-6 max-w-3xl text-3xl text-white sm:text-5xl">
            <Accented text={content.heroTitle} />
          </h1>
          <span className="gold-rule mt-8" />
          <p className="mt-8 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{content.heroText}</p>
          <a
            href="#apply"
            className="btn btn-gold mt-10"
          >
            {content.cta}
            <ArrowDown className="h-4 w-4" />
          </a>
        </div>
      </section>

      <section className="container-page py-20">
        <SectionHeading
          eyebrow="Open positions"
          title={content.positionsTitle}
          description={content.positionsDescription}
        />
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {content.positions.map(({ icon: Icon, title, intro, topics }) => (
            <article
              key={title}
              className="card p-8"
            >
              <Icon
                className="h-6 w-6 text-accent"
                strokeWidth={1.5}
              />
              <h3 className="mt-5 font-display text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm text-muted">{intro}</p>
              <div className="mt-5">
                <BulletList items={topics} />
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-panel">
        <div className="container-page grid gap-12 py-20 lg:grid-cols-2">
          <div>
            <SectionHeading
              eyebrow="The role"
              title={content.roleTitle}
            />
            <div className="mt-8">
              <BulletList items={content.responsibilities} />
            </div>
          </div>
          <div>
            <SectionHeading
              eyebrow="Standards"
              title={content.expectationsTitle}
            />
            <div className="mt-8">
              <BulletList items={content.expectations} />
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <SectionHeading
          eyebrow="Hiring process"
          title="What happens after you *apply*"
        />
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <div className="card p-8">
            <h3 className="font-display text-base font-semibold text-white">Compensation</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Compensation, payment structure, and related terms will be discussed during the one-on-one
              interview. Specific payment terms are not guaranteed by submitting an application and must be
              discussed before any arrangement is agreed upon.
            </p>
          </div>
          <div className="card p-8">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <CalendarDays className="h-4 w-4 text-accent" />
              Interview scheduling
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Applicants selected for an interview will receive instructions for booking a one-on-one
              interview through Calendly. Submitting an application does not mean you have been selected for
              an interview.
            </p>
          </div>
        </div>
      </section>

      <section
        id="apply"
        className="scroll-mt-20 border-t border-line bg-panel"
      >
        <div className="container-page max-w-3xl py-20">
          <SectionHeading
            eyebrow="Apply"
            title={content.formTitle}
            description="Discord sign-in is required so we can verify who you are. We only see your Discord username and avatar."
          />

          <div className="mt-10">
            {!member ? (
              <div className="card space-y-4 p-8">
                <p className="text-sm text-muted">Continue with Discord to start your application.</p>
                {isDiscordConfigured() ? (
                  <SignInWithDiscord
                    callbackUrl={`${careersPath}#apply`}
                    className="btn btn-gold w-full sm:w-auto"
                    label="Continue with Discord"
                  />
                ) : (
                  <p className="text-sm text-muted">
                    Discord sign-in isn&apos;t available yet. Please check back soon.
                  </p>
                )}
              </div>
            ) : application && !canReapply ? (
              <div
                className="card space-y-5 p-8"
                role="status"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {application.status === "SUBMITTED" ? "Application submitted" : "Your application"}
                  </h3>
                  <Badge tone={APPLICATION_TONE[application.status]}>
                    {labelFor(APPLICATION_STATUSES, application.status)}
                  </Badge>
                </div>
                <p className="text-sm leading-relaxed text-muted">{content.statusCopy[application.status]}</p>
                {opensAt && (
                  <p className="text-sm leading-relaxed text-cream">
                    You can apply again on {opensAt.toLocaleDateString("en-US", { dateStyle: "medium" })}.
                  </p>
                )}
                {application.status === "INTERVIEW" && (
                  <a
                    href={getCalendlyUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-gold"
                  >
                    Book your interview
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <p className="border-t border-line pt-4 text-xs text-muted">
                  Applied as @{application.discordUsername} ·{" "}
                  {application.createdAt.toLocaleDateString("en-US", { dateStyle: "medium" })}
                </p>
              </div>
            ) : (
              <div className="card p-6 sm:p-8">
                <CoachApplicationForm
                  key={track}
                  track={track}
                  discordUsername={member.profile.discordUsername}
                  action={submitCoachApplication.bind(null, track)}
                />
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
