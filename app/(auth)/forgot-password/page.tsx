"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import AuthShell from "@/components/auth/AuthShell";
import TurnstileWidget from "@/components/auth/TurnstileWidget";
import {
  FormError,
  StatusPanel,
  SubmitButton,
  linkButtonClass,
} from "@/components/auth/parts";
import { Field } from "@/components/ui/Field";
import { authErrorMessage } from "@/lib/auth/errors";
import { captchaEnabled } from "@/lib/auth/captcha";
import { useCooldown } from "@/hooks/useCooldown";

export default function ForgotPasswordPage() {
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState("");
  const [token, setToken] = useState<string | null>(null);

  const turnstile = useRef<TurnstileInstance>(null);
  const { remaining, start } = useCooldown();
  const locked = remaining > 0;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (locked) return;

    setLoading(true);
    setFormError("");

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      captchaToken: token ?? undefined,
    });

    turnstile.current?.reset();
    setToken(null);

    if (error) {
      setFormError(authErrorMessage(error.code, t.auth.errors, error.message));
      setLoading(false);
      return;
    }

    start(60);
    setSent(true);
    setLoading(false);
  }

  if (sent) {
    return (
      <AuthShell title={t.auth.forgot.title}>
        <StatusPanel
          icon={MailCheck}
          tone="success"
          title={t.auth.forgot.sentTitle}
        >
          <p>{t.auth.forgot.sentBody.replace("{email}", email)}</p>
          <button
            type="button"
            onClick={() => setSent(false)}
            disabled={locked}
            className="text-sm font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-60 disabled:no-underline"
          >
            {locked
              ? t.common.resendIn.replace("{s}", String(remaining))
              : t.auth.forgot.tryAgain}
          </button>
          <div>
            <Link href="/login" className={linkButtonClass}>
              {t.common.backToLogin}
            </Link>
          </div>
        </StatusPanel>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t.auth.forgot.title} subtitle={t.auth.forgot.subtitle}>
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

        <TurnstileWidget ref={turnstile} onToken={setToken} />

        <FormError message={formError} />
        <SubmitButton
          loading={loading}
          disabled={locked || (captchaEnabled && !token)}
        >
          {locked
            ? t.common.resendIn.replace("{s}", String(remaining))
            : t.auth.forgot.submit}
        </SubmitButton>

        <p className="text-center text-sm">
          <Link
            href="/login"
            className="font-medium text-primary hover:underline"
          >
            {t.common.backToLogin}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
