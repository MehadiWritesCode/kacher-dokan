"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, MapPinOff, Search } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import Logo from "@/components/ui/Logo";

export default function NotFoundView({
  fullScreen = false,
}: {
  /** true hole nijer-i full page (logo shoho), false hole layout-er bhitore */
  fullScreen?: boolean;
}) {
  const { t, locale } = useLocale();
  const n = t.notFound;
  const router = useRouter();

  const four = (4).toLocaleString(locale === "bn" ? "bn-BD" : "en-US");

  return (
    <main
      className={`relative flex flex-col items-center justify-center overflow-hidden px-4 py-16 text-center sm:px-6 ${
        fullScreen ? "min-h-dvh" : "min-h-[calc(100dvh-14rem)]"
      }`}
    >
      {/* soft glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 size-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        {fullScreen && (
          <Link href="/" aria-label={t.common.appName} className="mb-8">
            <Logo className="size-12" priority />
          </Link>
        )}

        {/* 4 [icon] 4 */}
        <div
          aria-hidden
          className="font-num flex items-center gap-2 text-7xl font-extrabold leading-none text-primary sm:gap-3 sm:text-8xl"
        >
          <span>{four}</span>
          <span className="relative flex size-20 items-center justify-center sm:size-24">
            <span className="absolute inset-0 animate-ping rounded-full bg-primary/15 motion-reduce:animate-none" />
            <span className="nf-float relative flex size-full items-center justify-center rounded-full border border-primary/25 bg-card text-primary shadow-lg shadow-primary/10">
              <MapPinOff className="size-9 sm:size-11" />
            </span>
          </span>
          <span>{four}</span>
        </div>

        <h1 className="mt-8 text-2xl font-bold sm:text-3xl">{n.title}</h1>
        <p className="mt-3 text-balance text-muted">{n.body}</p>

        <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/explore"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm shadow-primary/30 transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <Search className="size-4" aria-hidden />
            {n.explore}
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-semibold transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            {n.home}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => router.back()}
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {n.back}
        </button>
      </div>
    </main>
  );
}
