"use client";

import Image from "next/image";
import Link from "next/link";
import { MapPin, ShieldCheck, Truck } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import LanguageSwitcher from "@/components/ui/LanguageSwitcher";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Logo from "@/components/ui/Logo";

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
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex">
        <Image
          src="/images/auth-bg.jpg"
          alt=""
          fill
          sizes="(min-width: 1024px) 50vw, 0px"
          className="object-cover object-center"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-green-950/85 via-green-900/65 to-green-900/15"
        />

        <Link href="/" className="relative z-10 inline-flex w-fit">
          <Logo priority className="size-14 rounded-2xl shadow-lg" />
        </Link>

        <div className="relative z-10 space-y-6">
          <h2 className="text-4xl font-bold leading-tight drop-shadow-md">
            {t.brand.tagline}
          </h2>
          <p className="max-w-md text-lg text-primary-foreground/90 drop-shadow">
            {t.brand.description}
          </p>
          <ul className="space-y-3 drop-shadow">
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

        <span className="relative z-10" />
      </aside>

      <main className="flex flex-col">
        <div className="flex items-center justify-between gap-3 p-4 sm:p-6">
          <Link href="/" className="lg:invisible">
            <Logo priority />
          </Link>
          <div className="flex items-center gap-3">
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
