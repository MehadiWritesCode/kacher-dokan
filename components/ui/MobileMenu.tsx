"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, LogIn, LogOut, Menu, X, User } from "lucide-react";
import Avatar from "@/components/ui/Avatar";

export type MobileLink = {
  href: string;
  label: string;
  active?: boolean;
  badge?: ReactNode;
};
export type MobileUser = {
  name: string;
  email: string;
  roleLabel: string;
  avatarUrl?: string | null;
};

type Props = {
  links: MobileLink[];
  user: MobileUser | null;
  onLogout: () => void;
  loginLabel: string;
  signupLabel: string;
  logoutLabel: string;
  profileLabel: string;
  menuLabel: string;
  closeLabel: string;
  languageLabel: string;
  themeLabel: string;
  languageSwitcher: ReactNode;
  themeToggle: ReactNode;
};

export default function MobileMenu({
  links,
  user,
  onLogout,
  loginLabel,
  signupLabel,
  logoutLabel,
  profileLabel,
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

  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? closeLabel : menuLabel}
        className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:border-primary hover:text-primary md:hidden"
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
            className="fixed inset-0 -z-10 md:hidden"
            onClick={close}
          />
          <div
            id="mobile-menu"
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-background px-4 pb-5 pt-4 shadow-lg md:hidden"
          >
            <div className="mx-auto flex max-w-6xl flex-col gap-4">
              {links.length > 0 && (
                <nav className="flex flex-col gap-1">
                  {links.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={close}
                      aria-current={l.active ? "page" : undefined}
                      className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition ${
                        l.active
                          ? "bg-primary/10 text-primary"
                          : "text-foreground hover:bg-foreground/5"
                      }`}
                    >
                      {l.label}
                      {l.badge}
                    </Link>
                  ))}
                </nav>
              )}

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
                {user ? (
                  <>
                    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
                      <Avatar
                        name={user.name}
                        src={user.avatarUrl}
                        className="size-10"
                        textClass="text-base"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {user.name}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {user.email} · {user.roleLabel}
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/profile"
                      onClick={close}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
                    >
                      <User className="size-4" aria-hidden />
                      {profileLabel}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        onLogout();
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-danger transition hover:bg-danger/10"
                    >
                      <LogOut className="size-4" aria-hidden />
                      {logoutLabel}
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={close}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
                    >
                      <LogIn className="size-4" aria-hidden />
                      {loginLabel}
                    </Link>
                    <Link
                      href="/signup"
                      onClick={close}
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
