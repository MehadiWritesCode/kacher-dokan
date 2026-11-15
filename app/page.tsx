import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  LogIn,
  MapPin,
  ShoppingBasket,
  Store,
  Truck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { homeForRole } from "@/lib/auth/redirect";
import LanguageSwitcher from "@/components/ui/LanguageSwitcher";
import ThemeToggle from "@/components/ui/ThemeToggle";
import MobileMenu from "@/components/ui/MobileMenu";
import Logo from "@/components/ui/Logo";
import Footer from "../components/layout/Footer";

const stepIcons = [MapPin, Store, Truck];

const heroPrimaryBtn =
  "inline-flex items-center justify-center rounded-xl bg-white px-6 py-3 font-semibold text-primary transition hover:bg-white/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40";
const heroSecondaryBtn =
  "inline-flex items-center justify-center rounded-xl border border-white/40 bg-white/10 px-6 py-3 font-semibold text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30";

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
      <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <Link href="/" aria-label={t.common.appName}>
            <Logo priority />
          </Link>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 sm:flex">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>

            {appHref ? (
              <Link
                href={appHref}
                className="group hidden items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[13px] font-semibold text-primary-foreground shadow-sm shadow-primary/30 transition hover:bg-primary-hover hover:shadow-md sm:inline-flex"
              >
                {t.home.openApp}
                <ArrowRight
                  className="size-3.5 transition group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-[13px] font-semibold text-foreground transition hover:border-primary hover:text-primary sm:inline-flex"
                >
                  <LogIn className="size-3.5" aria-hidden />
                  {t.home.login}
                </Link>
                <Link
                  href="/signup"
                  className="group hidden items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[13px] font-semibold text-primary-foreground shadow-sm shadow-primary/30 transition hover:bg-primary-hover hover:shadow-md sm:inline-flex"
                >
                  {t.home.signup}
                  <ArrowRight
                    className="size-3.5 transition group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </>
            )}

            <MobileMenu
              appHref={appHref}
              loginLabel={t.home.login}
              signupLabel={t.home.signup}
              openAppLabel={t.home.openApp}
              menuLabel={locale === "bn" ? "মেনু খুলুন" : "Open menu"}
              closeLabel={locale === "bn" ? "মেনু বন্ধ করুন" : "Close menu"}
              languageLabel={locale === "bn" ? "ভাষা" : "Language"}
              themeLabel={locale === "bn" ? "থিম" : "Theme"}
              languageSwitcher={<LanguageSwitcher />}
              themeToggle={<ThemeToggle />}
            />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-primary px-4 pb-40 pt-16 text-center text-white sm:px-6 sm:pb-56 sm:pt-24">
          <Image
            src="/images/hero-bg.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[center_65%]"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-b from-green-950/80 via-green-950/55 to-green-950/25"
          />

          <div className="relative z-10 mx-auto max-w-6xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-sm text-white backdrop-blur">
              <ShoppingBasket className="size-4" aria-hidden />
              {t.home.badge}
            </span>

            <h1 className="mx-auto mt-6 max-w-3xl text-balance text-4xl font-bold leading-tight drop-shadow-md sm:text-5xl lg:text-6xl">
              {t.home.title}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-balance text-lg text-white/90 drop-shadow">
              {t.home.subtitle}
            </p>

            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Link href="/explore" className={heroPrimaryBtn}>
                {t.home.ctaExplore}
              </Link>
              {appHref ? (
                <Link href={appHref} className={heroSecondaryBtn}>
                  {t.home.openApp}
                </Link>
              ) : (
                <Link href="/signup" className={heroSecondaryBtn}>
                  {t.home.ctaShop}
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-y border-border bg-card">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <h2 className="text-center text-2xl font-bold sm:text-3xl">
              {t.home.howTitle}
            </h2>

            <ol className="mt-12 grid gap-5 md:grid-cols-3">
              {t.home.steps.map((step, i) => {
                const Icon = stepIcons[i] ?? MapPin;
                const num = (i + 1).toLocaleString(
                  locale === "bn" ? "bn-BD" : "en-US",
                  { minimumIntegerDigits: 2 },
                );
                return (
                  <li
                    key={step.title}
                    className="flex flex-col rounded-2xl border border-border bg-background p-6 transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-5" aria-hidden />
                      </div>
                      <span className="text-sm font-medium text-muted">
                        {num}
                      </span>
                    </div>

                    <h3 className="mt-5 text-base font-semibold sm:text-lg">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted sm:text-base">
                      {step.body}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* For shopkeepers */}
        {!appHref && (
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-16 text-center text-primary-foreground sm:px-12 sm:py-20">
              <Image
                src="/images/shop-bg.jpg"
                alt=""
                fill
                sizes="(min-width: 1152px) 1152px, 100vw"
                className="object-cover object-center"
              />
              <div aria-hidden className="absolute inset-0 bg-green-950/35" />
              <div
                aria-hidden
                className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(2,44,20,0.7),transparent_65%)]"
              />

              <div className="relative z-10">
                <h2 className="text-2xl font-bold drop-shadow-lg sm:text-3xl">
                  {t.home.shopsTitle}
                </h2>
                <p className="mx-auto mt-3 max-w-2xl font-medium text-white drop-shadow-lg">
                  {t.home.shopsBody}
                </p>
                <Link
                  href="/signup"
                  className="mt-6 inline-flex rounded-xl bg-primary-foreground px-6 py-3 font-semibold text-primary shadow-lg transition hover:opacity-90"
                >
                  {t.home.shopsCta}
                </Link>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
