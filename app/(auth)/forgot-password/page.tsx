"use client";

import { useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import AuthShell from "@/components/auth/AuthShell";
import {
  FormError,
  StatusPanel,
  SubmitButton,
  linkButtonClass,
} from "@/components/auth/parts";
import { Field } from "@/components/ui/Field";
import { authErrorMessage } from "@/lib/auth/errors";

export default function ForgotPasswordPage() {
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setFormError("");

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });

    if (error) {
      setFormError(authErrorMessage(error.code, t.auth.errors));
      setLoading(false);
      return;
    }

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
          <Link href="/login" className={linkButtonClass}>
            {t.common.backToLogin}
          </Link>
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

        <FormError message={formError} />
        <SubmitButton loading={loading}>{t.auth.forgot.submit}</SubmitButton>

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
