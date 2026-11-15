"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, LogIn, Menu, X } from "lucide-react";

type Props = {
  appHref: string | null;
  loginLabel: string;
  signupLabel: string;
  openAppLabel: string;
  menuLabel: string;
  closeLabel: string;
  languageLabel: string;
  themeLabel: string;
  languageSwitcher: ReactNode;
  themeToggle: ReactNode;
};

export default function MobileMenu({
  appHref,
  loginLabel,
  signupLabel,
  openAppLabel,
  menuLabel,
  closeLabel,
  languageLabel,
  themeLabel,
  languageSwitcher,
  themeToggle,
}: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? closeLabel : menuLabel}
        className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:border-primary hover:text-primary sm:hidden"
      >
        {open ? (
          <X className="size-5" aria-hidden />
        ) : (
          <Menu className="size-5" aria-hidden />
        )}
      </button>

      {open && (
        <>
          <div
            aria-hidden
            className="fixed inset-0 -z-10 sm:hidden"
            onClick={() => setOpen(false)}
          />
          <div
            id="mobile-menu"
            className="absolute inset-x-0 top-full border-b border-border bg-background px-4 pb-5 pt-4 shadow-lg sm:hidden"
          >
            <div className="mx-auto flex max-w-6xl flex-col gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-2">
                  <span className="text-sm font-medium">{languageLabel}</span>
                  {languageSwitcher}
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-2">
                  <span className="text-sm font-medium">{themeLabel}</span>
                  {themeToggle}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 border-t border-border pt-4">
                {appHref ? (
                  <Link
                    href={appHref}
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
                  >
                    {openAppLabel}
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
                    >
                      <LogIn className="size-4" aria-hidden />
                      {loginLabel}
                    </Link>
                    <Link
                      href="/signup"
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
                    >
                      {signupLabel}
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
