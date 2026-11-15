"use client";

import { LoaderCircle, type LucideIcon } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";

export function SubmitButton({
  loading,
  disabled,
  children,
}: {
  loading: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const { t } = useLocale();
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <>
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
          {t.common.loading}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger"
    >
      {message}
    </p>
  );
}

export function OrDivider() {
  const { t } = useLocale();
  return (
    <div className="flex items-center gap-3 text-xs uppercase text-muted">
      <span className="h-px flex-1 bg-border" />
      {t.common.or}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

export function StatusPanel({
  icon: Icon,
  tone,
  title,
  children,
}: {
  icon: LucideIcon;
  tone: "success" | "warning";
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4 text-center">
      <div
        className={`mx-auto flex size-12 items-center justify-center rounded-full ${
          tone === "success"
            ? "bg-primary/15 text-primary"
            : "bg-danger/10 text-danger"
        }`}
      >
        <Icon className="size-6" aria-hidden />
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="space-y-3 text-sm text-muted">{children}</div>
    </div>
  );
}

export const linkButtonClass =
  "inline-block rounded-xl bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition hover:bg-primary-hover";
