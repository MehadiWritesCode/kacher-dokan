"use client";

import { useMemo, useRef, useState } from "react";
import { CircleCheck } from "lucide-react";
import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import PasswordStrength from "@/components/auth/PasswordStrength";
import TurnstileWidget from "@/components/auth/TurnstileWidget";
import { FormError, SubmitButton } from "@/components/auth/parts";
import { PasswordField } from "@/components/ui/Field";
import { authErrorMessage } from "@/lib/auth/errors";
import { captchaEnabled } from "@/lib/auth/captcha";
import { checkPassword } from "@/lib/auth/password";
import { useCooldown } from "@/hooks/useCooldown";

const MAX_FAILURES = 5;
const LOCK_SECONDS = 30;

export default function PasswordForm({ email }: { email: string }) {
  const { t } = useLocale();
  const p = t.profile.password;

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [token, setToken] = useState<string | null>(null);

  const turnstile = useRef<TurnstileInstance>(null);
  const failures = useRef(0);
  const { remaining, start } = useCooldown();
  const locked = remaining > 0;

  const strength = useMemo(
    () => checkPassword(next, [email.split("@")[0] ?? ""]),
    [next, email],
  );

  const ready =
    current.length > 0 &&
    strength.ok &&
    next === confirm &&
    (!captchaEnabled || Boolean(token));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (locked) return;
    setError("");
    setNotice("");

    if (!strength.ok) {
      setError(t.auth.errors.passwordTooWeak);
      return;
    }
    if (next !== confirm) {
      setError(t.auth.errors.passwordMismatch);
      return;
    }
    if (next === current) {
      setError(t.auth.errors.samePassword);
      return;
    }

    setLoading(true);
    const supabase = createClient();

    // Verifying the current password proves it is really the account owner
    const verify = await supabase.auth.signInWithPassword({
      email,
      password: current,
      options: { captchaToken: token ?? undefined },
    });
    turnstile.current?.reset();
    setToken(null);

    if (verify.error) {
      failures.current += 1;
      if (failures.current >= MAX_FAILURES) {
        failures.current = 0;
        start(LOCK_SECONDS);
        setError(t.auth.errors.tooManyAttempts);
      } else {
        setError(
          verify.error.code === "invalid_credentials"
            ? t.profile.errors.wrongPassword
            : authErrorMessage(
                verify.error.code,
                t.auth.errors,
                verify.error.message,
              ),
        );
      }
      setLoading(false);
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: next,
    });
    if (updateError) {
      setError(
        authErrorMessage(updateError.code, t.auth.errors, updateError.message),
      );
      setLoading(false);
      return;
    }

    // Best effort: end every session except this one
    await supabase.auth.signOut({ scope: "others" });

    failures.current = 0;
    setCurrent("");
    setNext("");
    setConfirm("");
    setNotice(p.updated);
    setLoading(false);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      <h2 className="text-base font-semibold">{p.title}</h2>

      {/* Lets password managers attach the new password to the right account */}
      <input
        type="email"
        value={email}
        readOnly
        autoComplete="username"
        tabIndex={-1}
        aria-hidden
        className="sr-only"
      />

      <PasswordField
        label={p.current}
        required
        autoComplete="current-password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
      />

      <div className="space-y-3">
        <PasswordField
          label={p.new}
          required
          minLength={8}
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
        <PasswordStrength password={next} strength={strength} />
      </div>

      <PasswordField
        label={p.confirm}
        required
        minLength={8}
        autoComplete="new-password"
        aria-invalid={confirm.length > 0 && next !== confirm}
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
      />
      {confirm.length > 0 && next !== confirm && (
        <p className="-mt-3 text-xs text-danger">
          {t.auth.errors.passwordMismatch}
        </p>
      )}

      <TurnstileWidget ref={turnstile} onToken={setToken} />

      <FormError message={error} />
      {notice && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary"
        >
          <CircleCheck className="size-4 shrink-0" aria-hidden />
          {notice}
        </p>
      )}

      <div className="sm:max-w-xs">
        <SubmitButton loading={loading} disabled={locked || !ready}>
          {locked
            ? t.common.resendIn.replace("{s}", String(remaining))
            : p.submit}
        </SubmitButton>
      </div>
    </form>
  );
}
