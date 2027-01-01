import type { Metadata } from "next";
import { ExternalLink, Lock } from "lucide-react";
import { DiscordIcon } from "@/components/AuthButtons";
import { VMark } from "@/components/Logo";
import { getDiscordInviteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Ventrio+ — Coming Soon",
  description:
    "Ventrio+ is coming soon: a private space for young founders who want to go further, with closer access to coaches, experts and each other.",
};

const TIERS = [
  {
    name: "Member",
    text: "A private community to share ideas, get encouragement and meet founders from other countries.",
  },
  {
    name: "Builder",
    text: "Tools, templates and live discussions with industry experts to move your idea forward.",
  },
  { name: "Founder", text: "Monthly 1:1 coaching and personal feedback on your pitch or business plan." },
];

export default function PlusPage() {
  return (
    <section className="flex min-h-[calc(100vh-4.5rem)] items-center">
      <div className="container-page flex flex-col items-center py-20 text-center">
        <VMark className="h-auto w-16 text-gold" />
        <p className="eyebrow mt-10 inline-flex items-center gap-2">
          <Lock className="h-3.5 w-3.5" />
          Ventrio+ · Coming soon
        </p>
        <h1 className="display mt-4 max-w-3xl text-5xl text-white sm:text-6xl">
          The next level is <em className="accent">almost here.</em>
        </h1>
        <p className="mt-6 max-w-xl text-xl leading-relaxed text-muted">
          Ventrio+ is a private space for young founders who are ready to go further: closer access to
          coaches, conversations with people who have built real businesses, and a circle of builders from
          around the world cheering you on. We&apos;re putting the finishing touches on it.
        </p>

        <div className="mt-14 grid w-full max-w-4xl gap-4 text-left md:grid-cols-3">
          {TIERS.map((tier) => (
            <div
              key={tier.name}
              className="card p-7"
            >
              <p className="font-display text-sm font-semibold text-accent">{tier.name}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted">{tier.text}</p>
            </div>
          ))}
        </div>

        <a
          href={getDiscordInviteUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-gold mt-12"
        >
          <DiscordIcon />
          Join the Ventrio Discord to hear first
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <p className="mt-4 text-sm text-muted">The main Ventrio community stays free for everyone.</p>
      </div>
    </section>
  );
}
