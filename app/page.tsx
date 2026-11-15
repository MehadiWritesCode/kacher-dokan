import Link from "next/link";
import { MapPin, ShoppingBasket, Store, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { homeForRole } from "@/lib/auth/redirect";
import LanguageSwitcher from "@/components/ui/LanguageSwitcher";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Logo from "@/components/ui/Logo";

const stepIcons = [MapPin, Store, Truck];

const primaryBtn =
  "inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30";
const secondaryBtn =
  "inline-flex items-center justify-center rounded-xl border border-border bg-card px-6 py-3 font-semibold transition hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20";

export default async function HomePage() {
  const locale = await getLocale();
  const t = dictionaries[locale];

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let appHref: string | null = null;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    appHref = homeForRole(data?.role);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link href="/" aria-label={t.common.appName}>
          <Logo variant="mark" priority className="sm:hidden" />
          <Logo variant="full" priority className="hidden sm:block" />
        </Link>

        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <ThemeToggle />
          {appHref ? (
            <Link
              href={appHref}
              className="hidden rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover sm:inline-block"
            >
              {t.home.openApp}
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-foreground sm:inline-block"
              >
                {t.home.login}
              </Link>
              <Link
                href="/signup"
                className="hidden rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover sm:inline-block"
              >
                {t.home.signup}
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 text-center sm:px-6 sm:pt-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-sm text-muted">
            <ShoppingBasket className="size-4 text-primary" aria-hidden />
            {t.home.badge}
          </span>

          <h1 className="mx-auto mt-6 max-w-3xl text-balance text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            {t.home.title}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-balance text-lg text-muted">
            {t.home.subtitle}
          </p>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link href="/explore" className={primaryBtn}>
              {t.home.ctaExplore}
            </Link>
            {appHref ? (
              <Link href={appHref} className={secondaryBtn}>
                {t.home.openApp}
              </Link>
            ) : (
              <Link href="/signup" className={secondaryBtn}>
                {t.home.ctaShop}
              </Link>
            )}
          </div>

          {!appHref && (
            <div className="mt-6 flex justify-center gap-4 text-sm sm:hidden">
              <Link href="/login" className="text-primary hover:underline">
                {t.home.login}
              </Link>
              <Link href="/signup" className="text-primary hover:underline">
                {t.home.signup}
              </Link>
            </div>
          )}
        </section>

        {/* How it works */}
        <section className="border-y border-border bg-card">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="text-center text-2xl font-bold sm:text-3xl">
              {t.home.howTitle}
            </h2>

            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {t.home.steps.map((step, i) => {
                const Icon = stepIcons[i] ?? MapPin;
                return (
                  <li
                    key={step.title}
                    className="rounded-2xl border border-border bg-background p-6"
                  >
                    <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-6" aria-hidden />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                    <p className="mt-1 text-muted">{step.body}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* For shopkeepers */}
        {!appHref && (
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground sm:px-12">
              <h2 className="text-2xl font-bold sm:text-3xl">
                {t.home.shopsTitle}
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-primary-foreground/85">
                {t.home.shopsBody}
              </p>
              <Link
                href="/signup"
                className="mt-6 inline-flex rounded-xl bg-primary-foreground px-6 py-3 font-semibold text-primary transition hover:opacity-90"
              >
                {t.home.shopsCta}
              </Link>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-border py-6 text-center text-sm text-muted">
        © {t.common.appName} · {t.home.footer}
      </footer>
    </div>
  );
}
