"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import AuthShell from "@/components/auth/AuthShell";
import { FormError, OrDivider, SubmitButton } from "@/components/auth/parts";
import { Field, PasswordField } from "@/components/ui/Field";
import GoogleButton from "@/components/ui/GoogleButton";
import { authErrorMessage } from "@/lib/auth/errors";
import { resolveHome, safeNext } from "@/lib/auth/redirect";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useLocale();

  const next = safeNext(params.get("next"));
  const callbackFailed = params.get("error") === "auth";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setFormError("");

    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      setFormError(authErrorMessage(error?.code, t.auth.errors));
      setLoading(false);
      return;
    }

    router.replace(next ?? (await resolveHome(supabase, data.user.id)));
    router.refresh();
  }

  const shownError = formError || (callbackFailed ? t.auth.errors.oauth : "");

  return (
    <AuthShell title={t.auth.login.title} subtitle={t.auth.login.subtitle}>
      <div className="space-y-5">
        <GoogleButton
          label={t.auth.continueWithGoogle}
          next={next ?? undefined}
          onError={() => setFormError(t.auth.errors.oauth)}
        />

        <OrDivider />

        <form onSubmit={onSubmit} className="space-y-4">
          <Field
            label={t.auth.email}
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            placeholder={t.auth.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div>
            <PasswordField
              label={t.auth.password}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <div className="mt-2 text-right">
              <Link
                href="/forgot-password"
                className="text-sm text-primary hover:underline"
              >
                {t.auth.login.forgot}
              </Link>
            </div>
          </div>

          <FormError message={shownError} />
          <SubmitButton loading={loading}>{t.auth.login.submit}</SubmitButton>
        </form>

        <p className="text-center text-sm text-muted">
          {t.auth.login.noAccount}{" "}
          <Link
            href="/signup"
            className="font-medium text-primary hover:underline"
          >
            {t.auth.login.signupLink}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
