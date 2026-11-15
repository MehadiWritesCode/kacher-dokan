"use client";

import Link from "next/link";
import { MapPin, ShieldCheck, Store, Truck } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import LanguageSwitcher from "@/components/ui/LanguageSwitcher";
import ThemeToggle from "@/components/ui/ThemeToggle";

const pointIcons = [MapPin, Truck, ShieldCheck];

export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { t } = useLocale();

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,1.1fr)]">
      <aside className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold">
          <Store className="size-7" aria-hidden />
          {t.common.appName}
        </Link>

        <div className="space-y-6">
          <h2 className="text-4xl font-bold leading-tight">
            {t.brand.tagline}
          </h2>
          <p className="max-w-md text-lg text-primary-foreground/85">
            {t.brand.description}
          </p>
          <ul className="space-y-3">
            {t.brand.points.map((point, i) => {
              const Icon = pointIcons[i] ?? MapPin;
              return (
                <li key={point} className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  {point}
                </li>
              );
            })}
          </ul>
        </div>

        <span />
      </aside>

      <main className="flex flex-col">
        <div className="flex items-center justify-between gap-3 p-4 sm:p-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold lg:invisible"
          >
            <Store className="size-6 text-primary" aria-hidden />
            {t.common.appName}
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 pb-10">
          <div className="w-full max-w-md">
            <div className="mb-6 space-y-1 text-center sm:text-left">
              <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
              {subtitle && <p className="text-muted">{subtitle}</p>}
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8">
              {children}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
