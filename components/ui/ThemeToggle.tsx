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
      title={t.common.toggleTheme}
      className="icon-btn size-10"
    >
      <Sun className="size-[18px] dark:hidden" strokeWidth={1.8} aria-hidden />
      <Moon
        className="hidden size-[18px] dark:block"
        strokeWidth={1.8}
        aria-hidden
      />
    </button>
  );
}
