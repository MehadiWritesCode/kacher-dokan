"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import AuthShell from "@/components/auth/AuthShell";
import PasswordStrength from "@/components/auth/PasswordStrength";
import TurnstileWidget from "@/components/auth/TurnstileWidget";
import {
  FormError,
  OrDivider,
  StatusPanel,
  SubmitButton,
  linkButtonClass,
} from "@/components/auth/parts";
import { Field, PasswordField } from "@/components/ui/Field";
import GoogleButton from "@/components/ui/GoogleButton";
import { authErrorMessage } from "@/lib/auth/errors";
import { captchaEnabled } from "@/lib/auth/captcha";
import { checkPassword } from "@/lib/auth/password";
import { homeForRole } from "@/lib/auth/redirect";

type Role = "customer" | "shopkeeper";

export default function SignupPage() {
  const router = useRouter();
  const { t } = useLocale();

  const [role, setRole] = useState<Role>("customer");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const turnstile = useRef<TurnstileInstance>(null);

  const strength = useMemo(
    () =>
      checkPassword(password, [
        email.split("@")[0] ?? "",
        ...fullName.split(/\s+/),
      ]),
    [password, email, fullName],
  );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!strength.ok) {
      setFormError(t.auth.errors.passwordTooWeak);
      return;
    }

    setLoading(true);
    setFormError("");

    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        captchaToken: token ?? undefined,
      },
    });

    if (error) {
      setFormError(authErrorMessage(error.code, t.auth.errors, error.message));
      turnstile.current?.reset();
      setToken(null);
      setLoading(false);
      return;
    }

    if (!data.session) {
      setNeedsConfirm(true);
      setLoading(false);
      return;
    }

    router.replace(homeForRole(role));
    router.refresh();
  }

  if (needsConfirm) {
    return (
      <AuthShell title={t.auth.signup.title}>
        <StatusPanel
          icon={MailCheck}
          tone="success"
          title={t.auth.signup.checkEmailTitle}
        >
          <p>{t.auth.signup.checkEmailBody.replace("{email}", email)}</p>
          <Link href="/login" className={linkButtonClass}>
            {t.common.backToLogin}
          </Link>
        </StatusPanel>
      </AuthShell>
    );
  }

  const roles: { value: Role; label: string }[] = [
    { value: "customer", label: t.auth.signup.iAmCustomer },
    { value: "shopkeeper", label: t.auth.signup.iAmShopkeeper },
  ];

  return (
    <AuthShell title={t.auth.signup.title} subtitle={t.auth.signup.subtitle}>
      <div className="space-y-5">
        <div role="radiogroup" className="grid grid-cols-2 gap-2">
          {roles.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={role === value}
              onClick={() => setRole(value)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                role === value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <GoogleButton
          label={t.auth.continueWithGoogle}
          role={role}
          onError={() => setFormError(t.auth.errors.oauth)}
        />

        <OrDivider />

        <form onSubmit={onSubmit} className="space-y-4">
          <Field
            label={t.auth.fullName}
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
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

          <div className="space-y-3">
            <PasswordField
              label={t.auth.password}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <PasswordStrength password={password} strength={strength} />
          </div>

          <TurnstileWidget ref={turnstile} onToken={setToken} />

          <FormError message={formError} />
          <SubmitButton
            loading={loading}
            disabled={!strength.ok || (captchaEnabled && !token)}
          >
            {t.auth.signup.submit}
          </SubmitButton>
        </form>

        <p className="text-center text-sm text-muted">
          {t.auth.signup.haveAccount}{" "}
          <Link
            href="/login"
            className="font-medium text-primary hover:underline"
          >
            {t.auth.signup.loginLink}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
