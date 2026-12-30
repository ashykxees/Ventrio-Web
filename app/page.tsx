import Link from "next/link";
import { ArrowRight, Cross, GraduationCap, Lightbulb, Trophy, Users } from "lucide-react";
import { EventCard } from "@/components/cards";
import { Accented } from "@/components/Accent";
import { Photo } from "@/components/Photo";
import { EmptyState, SectionHeading } from "@/components/ui";
import { Teaser } from "@/components/Teaser";
import { FOUNDER_STORY } from "@/lib/founder";
import { PHOTOS } from "@/lib/photos";
import { prisma } from "@/lib/prisma";
import { getCurrentMemberSafe } from "@/lib/session";
import { isSiteLaunched } from "@/lib/site";
import { TESTIMONIALS } from "@/lib/testimonials";

const FEATURES = [
  {
    icon: Lightbulb,
    title: "Business & ideas",
    text: "Turn sparks into plans. Explore business ideas, test them with real feedback, and learn what it takes to launch.",
  },
  {
    icon: GraduationCap,
    title: "Lessons & coaching",
    text: "Practical classes in marketing, branding, sales and leadership, plus coaches who help you keep moving.",
  },
  {
    icon: Trophy,
    title: "Pitch competitions",
    text: "Practice your pitch, present your idea, and get honest feedback from judges in friendly competitions.",
  },
  {
    icon: Users,
    title: "Community",
    text: "Meet other 13–19 year olds who are building too. Share wins, ask questions, and find people to build with.",
  },
  {
    icon: Cross,
    title: "Faith & purpose",
    text: "Build with integrity. Grow in character and faith, and use your gifts to make a difference for others.",
  },
];

export default async function HomePage() {
  const member = await getCurrentMemberSafe();

  if (!isSiteLaunched() && !member?.isAdmin) {
    return <Teaser member={member} />;
  }

  const now = new Date();

  const [events, announcements] = await Promise.all([
    prisma.event.findMany({
      where: {
        status: "PUBLISHED",
        OR: [{ endsAt: { gte: now } }, { endsAt: null, startsAt: { gte: now } }],
      },
      orderBy: { startsAt: "asc" },
      take: 3,
    }),
    prisma.announcement.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 2,
    }),
  ]);

  const joinHref = member ? "/community" : "/login";

  return (
    <>
      <section className="container-page grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-28">
        <div>
          <h1 className="display text-5xl text-white sm:text-6xl lg:text-7xl">
            You&apos;re young. Build it <em className="accent">anyway.</em>
          </h1>
          <p className="mt-6 max-w-xl text-xl leading-relaxed text-muted">
            Ventrio is where young entrepreneurs learn business, test ideas, compete and grow in faith,
            together.
          </p>
          <div className="mt-10">
            <Link
              href={joinHref}
              className="btn btn-gold"
            >
              Join Ventrio
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-4 text-sm text-muted">Free for ages 13–19.</p>
        </div>
        <Photo
          photo={PHOTOS.hero}
          className="aspect-[16/9] sm:aspect-[4/3]"
          priority
        />
      </section>

      <section className="border-y border-line bg-panel">
        <div className="container-page grid gap-10 py-20 sm:py-28 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16">
          <Photo
            photo={PHOTOS.founder}
            className="aspect-square w-32 sm:w-40 lg:w-full"
            sizes="(min-width: 1024px) 14rem, 10rem"
          />
          <article className="max-w-2xl">
            <p className="eyebrow">{FOUNDER_STORY.label}</p>
            <h2 className="display mt-3 text-3xl text-white sm:text-4xl">
              <Accented text={FOUNDER_STORY.title} />
            </h2>
            <div className="mt-8 space-y-5 text-lg leading-relaxed text-cream">
              {FOUNDER_STORY.paragraphs.map((paragraph) => (
                <p key={paragraph.text}>
                  {paragraph.text}
                  {"highlight" in paragraph && (
                    <>
                      {" "}
                      <strong className="font-semibold text-white">{paragraph.highlight}</strong>
                    </>
                  )}
                </p>
              ))}
            </div>
            <p className="mt-10 font-display text-2xl font-semibold text-white">{FOUNDER_STORY.name}</p>
            <p className="text-muted">{FOUNDER_STORY.role}</p>
          </article>
        </div>
      </section>

      <section className="container-page py-20 sm:py-28">
        <SectionHeading
          eyebrow="What you'll find here"
          title="Everything you need to start *building*"
          description="Practical lessons, real feedback, friendly competition and people who share your faith, all in one place."
        />
        <div className="mt-12 flex flex-wrap justify-center gap-5">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="card w-full p-7 sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/60 text-accent">
                <Icon
                  className="h-5 w-5"
                  strokeWidth={1.75}
                />
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold text-white">{title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {TESTIMONIALS.length > 0 && (
        <section className="border-y border-line bg-panel">
          <div className="container-page py-20 sm:py-28">
            <SectionHeading
              eyebrow="From our members"
              title="What members are *building*"
            />
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              {TESTIMONIALS.map((testimonial) => (
                <figure
                  key={testimonial.quote}
                  className="card p-8"
                >
                  <blockquote className="text-lg leading-relaxed text-cream">
                    “{testimonial.quote}”
                  </blockquote>
                  <figcaption className="mt-6">
                    <span className="font-display font-semibold text-cream">{testimonial.name}</span>
                    {testimonial.detail && <span className="text-muted"> · {testimonial.detail}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className={TESTIMONIALS.length > 0 ? "" : "border-t border-line"}>
        <div className="container-page py-20 sm:py-28">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Events"
              title="Coming up *next*"
            />
            {events.length > 0 && (
              <Link
                href="/events"
                className="inline-flex items-center gap-2 font-semibold text-accent hover:text-cream"
              >
                View all events
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
          <div className="mt-12">
            {events.length > 0 ? (
              <div className="grid gap-4">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="New events coming soon"
                description="Classes, coaching calls, networking nights and pitch competitions are on the way. Join the community to hear about them first."
                action={
                  <Link
                    href="/community"
                    className="btn btn-outline btn-sm"
                  >
                    Join the community
                  </Link>
                }
              />
            )}
          </div>
        </div>
      </section>

      {announcements.length > 0 && (
        <section className="border-t border-line bg-panel">
          <div className="container-page py-20 sm:py-28">
            <SectionHeading
              eyebrow="Announcements"
              title="Latest from Ventrio"
            />
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              {announcements.map((announcement) => (
                <article
                  key={announcement.id}
                  className="card p-7"
                >
                  <h3 className="font-display text-xl font-semibold text-white">{announcement.title}</h3>
                  <p className="mt-3 leading-relaxed whitespace-pre-line text-muted">{announcement.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-white text-charcoal">
        <div className="container-page py-20 text-center sm:py-28">
          <h2 className="display text-4xl text-charcoal sm:text-5xl">
            Build better <em className="accent">together.</em>
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-lg text-charcoal/70">
            Free to join for young entrepreneurs ages 13–19. Sign in with Discord to create your member
            profile.
          </p>
          <div className="mt-10">
            <Link
              href={joinHref}
              className="btn btn-dark"
            >
              Join Ventrio
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
