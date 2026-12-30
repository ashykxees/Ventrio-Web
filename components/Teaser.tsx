import Link from "next/link";
import { Check, ExternalLink } from "lucide-react";
import { VMark } from "@/components/Logo";
import { DiscordIcon, SignInWithDiscord, SignOutButton } from "@/components/AuthButtons";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { SubmitButton } from "@/components/SubmitButton";
import { setLaunchNotify } from "@/app/actions/launch";
import type { CurrentMember } from "@/lib/session";
import { getDiscordInviteUrl, isDiscordConfigured } from "@/lib/site";

export function Teaser({ member }: { member: CurrentMember | null }) {
  const invite = getDiscordInviteUrl();
  const profile = member?.profile;

  return (
    <section className="flex min-h-[calc(100vh-4.5rem)] items-center">
      <div className="container-page flex flex-col items-center py-20 text-center">
        <VMark className="h-auto w-16 text-gold" />
        <p className="eyebrow mt-10">Coming soon</p>
        <h1 className="display mt-4 max-w-3xl text-5xl text-white sm:text-6xl">
          You&apos;re young. Build it <em className="accent">anyway.</em>
        </h1>
        <p className="mt-6 max-w-xl text-xl leading-relaxed text-muted">
          Ventrio is where young entrepreneurs learn business, test ideas, compete and grow in faith,
          together. We&apos;re getting ready to launch.
        </p>

        <div className="mt-12 w-full max-w-md">
          {member && profile ? (
            <div className="card p-6 text-left sm:p-8">
              <div className="flex items-center gap-4">
                <ProfileAvatar
                  discordId={profile.discordId}
                  avatar={profile.discordAvatar}
                  size={52}
                />
                <div>
                  <p className="flex items-center gap-2 font-display font-semibold text-white">
                    <Check className="h-4 w-4 text-accent" />
                    You&apos;re on the list
                  </p>
                  <p className="text-sm text-muted">Signed in as @{profile.discordUsername}</p>
                </div>
              </div>

              <p className="mt-6 text-sm leading-relaxed text-muted">
                {profile.joinedGuildAt
                  ? "You've been added to the Ventrio Discord server."
                  : "Join the Ventrio Discord server so you don't miss anything."}{" "}
                {profile.notifyOnLaunch
                  ? "Our bot will DM you the moment the website launches."
                  : "Launch DMs are turned off."}
              </p>

              <a
                href={invite}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-gold mt-6 w-full"
              >
                <DiscordIcon />
                Open the Ventrio Discord
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                <form action={setLaunchNotify.bind(null, !profile.notifyOnLaunch)}>
                  <SubmitButton
                    className="text-xs text-muted underline-offset-4 hover:text-cream hover:underline"
                    pendingLabel="Saving…"
                  >
                    {profile.notifyOnLaunch ? "Don't DM me at launch" : "DM me when Ventrio launches"}
                  </SubmitButton>
                </form>
                <SignOutButton className="text-xs text-muted underline-offset-4 hover:text-cream hover:underline" />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {isDiscordConfigured() ? (
                <SignInWithDiscord
                  callbackUrl="/"
                  className="btn btn-gold w-full"
                  label="Sign in with Discord"
                />
              ) : (
                <p className="text-sm text-muted">Sign-in opens soon.</p>
              )}
              <a
                href={invite}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline w-full"
              >
                Join the Discord server
              </a>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                Signing in adds you to the Ventrio Discord server, and we&apos;ll DM you when the website
                launches. We only see your Discord username and avatar.{" "}
                <Link
                  href="/privacy"
                  className="text-cream hover:text-accent"
                >
                  Privacy
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function TeaserFooter() {
  return (
    <footer className="border-t border-line">
      <div className="container-page flex flex-col items-center justify-between gap-3 py-6 text-xs text-muted sm:flex-row">
        <p>© {new Date().getFullYear()} Ventrio</p>
        <nav
          className="flex gap-5"
          aria-label="Legal"
        >
          <Link
            href="/privacy"
            className="hover:text-cream"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="hover:text-cream"
          >
            Terms
          </Link>
          <Link
            href="/contact"
            className="hover:text-cream"
          >
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  );
}
