"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CircleCheck, LoaderCircle, TriangleAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import AuthShell from "@/components/auth/AuthShell";
import PasswordStrength from "@/components/auth/PasswordStrength";
import {
  FormError,
  StatusPanel,
  SubmitButton,
  linkButtonClass,
} from "@/components/auth/parts";
import { PasswordField } from "@/components/ui/Field";
import { authErrorMessage } from "@/lib/auth/errors";
import { checkPassword } from "@/lib/auth/password";
import { resolveHome } from "@/lib/auth/redirect";

type Status = "checking" | "ready" | "expired" | "done";

export default function ResetPasswordPage() {
  const { t } = useLocale();
  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [home, setHome] = useState("/");
  const [emailName, setEmailName] = useState("");

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        setEmailName(data.user?.email?.split("@")[0] ?? "");
        setStatus(data.user ? "ready" : "expired");
      });
  }, []);

  const strength = useMemo(
    () => checkPassword(password, [emailName]),
    [password, emailName],
  );

  const mismatch = confirm.length > 0 && password !== confirm;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");

    if (!strength.ok) {
      setFormError(t.auth.errors.passwordTooWeak);
      return;
    }
    if (password !== confirm) {
      setFormError(t.auth.errors.passwordMismatch);
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.updateUser({ password });

    if (error || !data.user) {
      setFormError(
        authErrorMessage(error?.code, t.auth.errors, error?.message),
      );
      setLoading(false);
      return;
    }

    setHome(await resolveHome(supabase, data.user.id));
    setStatus("done");
    setLoading(false);
  }

  if (status === "checking") {
    return (
      <AuthShell title={t.auth.reset.title}>
        <div className="flex items-center justify-center gap-2 py-6 text-muted">
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
          {t.auth.reset.checking}
        </div>
      </AuthShell>
    );
  }

  if (status === "expired") {
    return (
      <AuthShell title={t.auth.reset.title}>
        <StatusPanel
          icon={TriangleAlert}
          tone="warning"
          title={t.auth.reset.expiredTitle}
        >
          <p>{t.auth.reset.expiredBody}</p>
          <Link href="/forgot-password" className={linkButtonClass}>
            {t.auth.reset.requestNew}
          </Link>
        </StatusPanel>
      </AuthShell>
    );
  }

  if (status === "done") {
    return (
      <AuthShell title={t.auth.reset.title}>
        <StatusPanel
          icon={CircleCheck}
          tone="success"
          title={t.auth.reset.successTitle}
        >
          <p>{t.auth.reset.successBody}</p>
          <Link href={home} className={linkButtonClass}>
            {t.common.continue}
          </Link>
        </StatusPanel>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t.auth.reset.title} subtitle={t.auth.reset.subtitle}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-3">
          <PasswordField
            label={t.auth.reset.newPassword}
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordStrength password={password} strength={strength} />
        </div>

        <PasswordField
          label={t.auth.reset.confirmPassword}
          required
          minLength={8}
          autoComplete="new-password"
          aria-invalid={mismatch}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        {mismatch && (
          <p className="-mt-2 text-xs text-danger">
            {t.auth.errors.passwordMismatch}
          </p>
        )}

        <FormError message={formError} />
        <SubmitButton
          loading={loading}
          disabled={
            !strength.ok || password !== confirm || confirm.length === 0
          }
        >
          {t.auth.reset.submit}
        </SubmitButton>
      </form>
    </AuthShell>
  );
}
