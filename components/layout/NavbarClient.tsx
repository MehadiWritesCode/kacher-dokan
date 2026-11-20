"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, LogIn, LogOut, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import Avatar from "@/components/ui/Avatar";
import Logo from "@/components/ui/Logo";
import LanguageSwitcher from "@/components/ui/LanguageSwitcher";
import ThemeToggle from "@/components/ui/ThemeToggle";
import MobileMenu, { type MobileLink } from "@/components/ui/MobileMenu";
import CartLink from "@/components/cart/CartLink";
import PendingBadge from "@/components/order/PendingBadge";
import CountBadge from "@/components/ui/CountBadge";
import MessagesLink from "@/components/messages/MessagesLink";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

type Role = "customer" | "shopkeeper" | "admin";
export type NavUser = {
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string | null;
  shopId?: string | null;
  pendingShops?: number;
};
type NavLink = { href: string; label: string; exact?: boolean };

export default function NavbarClient({ user }: { user: NavUser | null }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const [userOpen, setUserOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const userRef = useRef<HTMLDivElement>(null);
  const showCart = !user || user.role === "customer";
  const showMessages = user?.role === "customer" || user?.role === "shopkeeper";

  useEffect(() => {
    if (!userOpen) return;
    function onDown(e: MouseEvent) {
      if (!userRef.current?.contains(e.target as Node)) setUserOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setUserOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [userOpen]);

  const links: NavLink[] = (() => {
    switch (user?.role) {
      case "shopkeeper":
        return [
          { href: "/dashboard", label: t.nav.dashboard, exact: true },
          { href: "/dashboard/shop", label: t.nav.myShop },
          { href: "/dashboard/products", label: t.nav.products },
          { href: "/dashboard/orders", label: t.nav.shopOrders },
        ];
      case "admin":
        return [{ href: "/admin/shops", label: t.nav.shops }];
      case "customer":
        return [
          { href: "/explore", label: t.nav.explore },
          { href: "/orders", label: t.nav.orders },
        ];
      default:
        return [{ href: "/explore", label: t.nav.explore }];
    }
  })();

  const isActive = (l: NavLink) =>
    l.exact
      ? pathname === l.href
      : pathname === l.href || pathname.startsWith(l.href + "/");

  const mobileLinks: MobileLink[] = links.map((l) => ({
    href: l.href,
    label: l.label,
    active: isActive(l),
    badge:
      l.href === "/dashboard/orders" && user?.shopId ? (
        <PendingBadge shopId={user.shopId} />
      ) : l.href === "/admin/shops" && (user?.pendingShops ?? 0) > 0 ? (
        <CountBadge
          count={user?.pendingShops ?? 0}
          label={t.adminShops.pendingBadge}
        />
      ) : undefined,
  }));

  function askLogout() {
    setUserOpen(false);
    setLogoutError("");
    setConfirmOpen(true);
  }

  async function logout() {
    setLoggingOut(true);
    setLogoutError("");
    const { error } = await createClient().auth.signOut();
    setLoggingOut(false);

    if (error) {
      setLogoutError(t.nav.logoutFailed);
      return;
    }
    setConfirmOpen(false);
    router.replace("/");
    router.refresh();
  }

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition ${
      active
        ? "bg-primary/10 text-primary"
        : "text-muted hover:bg-foreground/5 hover:text-foreground"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" aria-label={t.common.appName}>
            <Logo priority />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l) ? "page" : undefined}
                className={navLinkClass(isActive(l))}
              >
                {l.label}
                {l.href === "/dashboard/orders" && user?.shopId && (
                  <PendingBadge shopId={user.shopId} />
                )}
                {l.href === "/admin/shops" && (user?.pendingShops ?? 0) > 0 && (
                  <CountBadge
                    count={user?.pendingShops ?? 0}
                    label={t.adminShops.pendingBadge}
                  />
                )}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {showMessages && <MessagesLink />}
          {showCart && <CartLink />}
          {/* MOBILE */}
          <div className="hidden items-center gap-3 md:flex">
            <LanguageSwitcher />
            <ThemeToggle />

            {user ? (
              <div ref={userRef} className="relative">
                <button
                  type="button"
                  onClick={() => setUserOpen((o) => !o)}
                  aria-haspopup="menu"
                  aria-expanded={userOpen}
                  aria-label={t.nav.account}
                  className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-2.5 transition hover:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                >
                  <Avatar name={user.name} src={user.avatarUrl} />
                  <ChevronDown
                    className={`size-4 text-muted transition ${userOpen ? "rotate-180" : ""}`}
                    aria-hidden
                  />
                </button>

                {userOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-border bg-card shadow-lg"
                  >
                    <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                      <Avatar
                        name={user.name}
                        src={user.avatarUrl}
                        className="size-10"
                        textClass="text-base"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{user.name}</p>
                        <p className="truncate text-xs text-muted">
                          {user.email}
                        </p>
                        <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                          {t.nav.roles[user.role]}
                        </span>
                      </div>
                    </div>
                    <Link
                      href="/profile"
                      role="menuitem"
                      onClick={() => setUserOpen(false)}
                      className="flex w-full items-center gap-2 px-4 py-3 text-sm transition hover:bg-foreground/5"
                    >
                      <User className="size-4" aria-hidden />
                      {t.nav.profile}
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={askLogout}
                      className="flex w-full items-center gap-2 px-4 py-3 text-sm text-danger transition hover:bg-danger/10"
                    >
                      <LogOut className="size-4" aria-hidden />
                      {t.nav.logout}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-[13px] font-semibold text-foreground transition hover:border-primary hover:text-primary"
                >
                  <LogIn className="size-3.5" aria-hidden />
                  {t.nav.login}
                </Link>
                <Link
                  href="/signup"
                  className="group inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[13px] font-semibold text-primary-foreground shadow-sm shadow-primary/30 transition hover:bg-primary-hover hover:shadow-md"
                >
                  {t.nav.signup}
                  <ArrowRight
                    className="size-3.5 transition group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </>
            )}
          </div>

          {/* MOBILE */}

          <MobileMenu
            links={mobileLinks}
            user={
              user
                ? {
                    name: user.name,
                    email: user.email,
                    roleLabel: t.nav.roles[user.role],
                    avatarUrl: user.avatarUrl,
                  }
                : null
            }
            onLogout={askLogout}
            loginLabel={t.nav.login}
            signupLabel={t.nav.signup}
            logoutLabel={t.nav.logout}
            profileLabel={t.nav.profile}
            menuLabel={t.nav.openMenu}
            closeLabel={t.nav.closeMenu}
            languageLabel={t.nav.language}
            themeLabel={t.nav.theme}
            languageSwitcher={<LanguageSwitcher />}
            themeToggle={<ThemeToggle />}
          />
        </div>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void logout()}
        title={t.nav.logoutTitle}
        description={t.nav.logoutBody}
        confirmLabel={loggingOut ? t.nav.loggingOut : t.nav.logout}
        cancelLabel={t.nav.logoutCancel}
        icon={<LogOut className="size-6" aria-hidden />}
        busy={loggingOut}
        error={logoutError}
      />
    </header>
  );
}
