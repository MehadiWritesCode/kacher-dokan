import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { dictionaries } from "@/lib/i18n/dictionaries";
import Avatar from "@/components/ui/Avatar";
import ProfileForm from "@/components/profile/ProfileForm";
import PasswordForm from "@/components/profile/PasswordForm";

export const metadata: Metadata = { title: "Profile settings" };

export default async function ProfilePage() {
  const t = dictionaries[await getLocale()];
  const p = t.profile;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, role")
    .eq("id", user.id)
    .single();

  const email = user.email ?? "";
  const name = profile?.full_name ?? "";
  const role = profile?.role ?? "customer";

  const providers = new Set((user.identities ?? []).map((i) => i.provider));
  const hasPassword = providers.has("email");
  const hasGoogle = providers.has("google");

  const meta = user.user_metadata as Record<string, unknown>;
  const avatarUrl =
    typeof meta.avatar_url === "string"
      ? meta.avatar_url
      : typeof meta.picture === "string"
        ? meta.picture
        : null;

  const badge =
    "rounded-full bg-foreground/10 px-2.5 py-0.5 text-xs font-medium text-muted";

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{p.title}</h1>
        <p className="text-muted">{p.subtitle}</p>
      </div>

      <section
        aria-label={p.accountType}
        className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6"
      >
        <Avatar
          name={name || email}
          src={avatarUrl}
          className="size-16"
          textClass="text-2xl"
        />
        <div className="min-w-0 space-y-1">
          <h2 className="truncate text-lg font-semibold">{name || email}</h2>
          <p className="truncate text-sm text-muted">{email}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              {t.nav.roles[role]}
            </span>
            {hasPassword && <span className={badge}>{p.methodEmail}</span>}
            {hasGoogle && <span className={badge}>{p.methodGoogle}</span>}
          </div>
        </div>
      </section>

      <ProfileForm
        userId={user.id}
        initialName={name}
        initialPhone={profile?.phone ?? ""}
      />

      {hasPassword ? (
        <PasswordForm email={email} />
      ) : (
        <section className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <KeyRound className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 space-y-1">
              <h2 className="text-base font-semibold">
                {p.password.googleTitle}
              </h2>
              <p className="text-sm text-muted">{p.password.googleBody}</p>
            </div>
          </div>
          <Link
            href="/forgot-password"
            className="inline-flex rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:border-primary hover:text-primary"
          >
            {p.password.googleCta}
          </Link>
        </section>
      )}
    </div>
  );
}
