"use client";

import { useLocale } from "@/components/providers/LocaleProvider";
import { BdFlag, GbFlag } from "@/components/ui/Flags";

export default function LanguageSwitcher() {
  const { locale, setLocale } = useLocale();
  const isEn = locale === "en";
  const Flag = isEn ? GbFlag : BdFlag;

  return (
    <button
      type="button"
      onClick={() => setLocale(isEn ? "bn" : "en")}
      lang={isEn ? "en" : "bn"}
      aria-label={isEn ? "বাংলায় পরিবর্তন করুন" : "Switch to English"}
      title={isEn ? "বাংলা" : "English"}
      className="icon-btn h-10 gap-2 px-3 text-xs font-bold tracking-wider"
    >
      <span className="flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-full [&>svg]:size-full">
        <Flag />
      </span>
      <span>{isEn ? "EN" : "BN"}</span>
    </button>
  );
}
