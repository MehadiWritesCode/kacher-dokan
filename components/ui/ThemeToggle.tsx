"use client";

import { Moon, Sun } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";

export default function ThemeToggle() {
  const { t } = useLocale();

  function toggle() {
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t.common.toggleTheme}
      className="flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted transition hover:text-foreground"
    >
      <Sun className="hidden size-5 dark:block" aria-hidden />
      <Moon className="size-5 dark:hidden" aria-hidden />
    </button>
  );
}
