import type { Metadata } from "next";
import { BadgeDollarSign, ExternalLink, Lock, MessagesSquare } from "lucide-react";
import { DiscordIcon } from "@/components/AuthButtons";
import { PageHeader, SectionHeading } from "@/components/ui";
import { VENTRIO_PLUS_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Ventrio+",
  description:
    "Ventrio+ is a members-only Discord server with exclusive chats with coaches, discounted 1:1 coaching and exclusive events.",
};

const PERKS = [
  {
    icon: MessagesSquare,
    title: "Exclusive Chats",
    text: "Join a chat with other exclusive members with special access to speak with coaches.",
  },
  {
    icon: BadgeDollarSign,
    title: "Discounted 1:1 Pricing",
    text: "Receive exclusive discounts when booking a 1:1 call with a coach!",
  },
  {
    icon: Lock,
    title: "Exclusive Events",
    text: "Gain access to special giveaways, competitions, and more!",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Subscribe",
    text: "Choose Ventrio+ on our LaunchPass page and complete checkout.",
  },
  {
    step: "02",
    title: "Connect Discord",
    text: "Link your Discord account during checkout to get your invite to the Ventrio+ server.",
  },
  {
    step: "03",
    title: "Unlock your perks",
    text: "Join the private chats, book discounted 1:1 calls and get into exclusive events.",
  },
];

function JoinButton({ label = "Join Ventrio+" }: { label?: string }) {
  return (
    <a
      href={VENTRIO_PLUS_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="btn btn-gold"
    >
      <DiscordIcon />
      {label}
      <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}

export default function PlusPage() {
  return (
    <>
      <PageHeader
        eyebrow="Ventrio+"
        title="Get closer to the coaches with Ventrio+"
        description="Ventrio+ is a separate, members-only Discord server for young entrepreneurs who want more. Subscribers get exclusive chats with coaches, discounted 1:1 calls and access to exclusive events."
      >
        <div className="flex flex-wrap items-center gap-4">
          <JoinButton />
          <p className="text-sm text-slate">Subscriptions are handled securely by LaunchPass.</p>
        </div>
      </PageHeader>

      <section className="container-page py-20 sm:py-28">
        <SectionHeading
          eyebrow="Subscriber perks"
          title="What you get with Ventrio+"
        />
        <div className="mt-14 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
          {PERKS.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="bg-charcoal p-8"
            >
              <Icon
                className="h-6 w-6 text-gold"
                strokeWidth={1.5}
              />
              <h3 className="mt-6 font-display text-sm font-semibold tracking-[0.18em] text-cream uppercase">
                {title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-ink">
        <div className="container-page py-20 sm:py-28">
          <SectionHeading
            eyebrow="How it works"
            title="Join in three steps"
          />
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="card p-8"
              >
                <p className="font-display text-sm font-semibold tracking-[0.2em] text-gold">{item.step}</p>
                <h3 className="mt-5 font-display text-base font-semibold text-cream">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate">{item.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-10 max-w-2xl text-sm leading-relaxed text-slate">
            The main Ventrio community stays free for everyone. Ventrio+ is an optional extra, and you can
            manage or cancel your subscription through LaunchPass at any time.
          </p>
        </div>
      </section>

      <section className="container-page py-20 text-center sm:py-28">
        <SectionHeading
          align="center"
          eyebrow="Ready to go further?"
          title="Build better together with Ventrio+"
        />
        <div className="mt-10 flex justify-center">
          <JoinButton label="Subscribe to Ventrio+" />
        </div>
      </section>
    </>
  );
}
