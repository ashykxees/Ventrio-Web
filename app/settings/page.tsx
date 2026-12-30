import type { Metadata } from "next";
import { SignOutButton } from "@/components/AuthButtons";
import { DeleteAccountForm, PrivacyForm } from "@/components/SettingsForms";
import { deleteAccount, updatePrivacy } from "@/app/actions/profile";
import { requireMember } from "@/lib/session";
import { SectionTitle } from "@/components/profile/ProfileShell";

export const metadata: Metadata = {
  title: "Privacy & account",
};

export default async function SettingsPage() {
  const { profile } = await requireMember("/settings");

  return (
    <section className="max-w-3xl">
      <SectionTitle
        eyebrow="Account"
        title="Privacy & account"
      />

      <div className="card p-6 sm:p-8">
        <h2 className="font-display text-base font-semibold text-white">Privacy</h2>
        <p className="mt-2 text-sm text-muted">
          Your profile is private until you choose to make it public. You decide which fields appear.
        </p>
        <div className="mt-6">
          <PrivacyForm
            profile={profile}
            action={updatePrivacy}
          />
        </div>
      </div>

      <div className="card mt-6 p-6 sm:p-8">
        <h2 className="font-display text-base font-semibold text-white">Connected account</h2>
        <p className="mt-2 text-sm text-muted">
          Signed in with Discord as <span className="text-cream">@{profile.discordUsername}</span>. Your
          username and avatar update automatically each time you sign in.
        </p>
        <div className="mt-6">
          <SignOutButton className="btn btn-outline" />
        </div>
      </div>

      <div className="card mt-6 border-red-400/30 p-6 sm:p-8">
        <h2 className="font-display text-base font-semibold text-white">Delete account</h2>
        <p className="mt-2 text-sm text-muted">
          Permanently delete your profile, event registrations and competition submissions. This can&apos;t be
          undone.
        </p>
        <div className="mt-6">
          <DeleteAccountForm action={deleteAccount} />
        </div>
      </div>
    </section>
  );
}
