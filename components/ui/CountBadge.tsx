"use client";

import { useLocale } from "@/components/providers/LocaleProvider";

export default function CountBadge({
  count,
  label,
}: {
  count: number;
  label: string;
}) {
  const { locale } = useLocale();
  if (count <= 0) return null;

  const nf = locale === "bn" ? "bn-BD" : "en-US";
  const shown =
    count > 99 ? `${(99).toLocaleString(nf)}+` : count.toLocaleString(nf);

  return (
    <span
      aria-label={label.replace("{n}", count.toLocaleString(nf))}
      className="font-num ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold leading-5 text-white"
    >
      {shown}
    </span>
  );
}
