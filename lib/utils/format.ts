const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

const numberLocale = (locale: string) => (locale === "bn" ? "bn-BD" : "en-US");

export function formatKm(meters: number, locale: string): string {
  return (meters / 1000).toLocaleString(numberLocale(locale), {
    maximumFractionDigits: 1,
  });
}

export function formatDistance(
  meters: number,
  locale: string,
  units: { m: string; km: string },
): string {
  const nf = numberLocale(locale);
  if (meters < 995) {
    const rounded = Math.max(10, Math.round(meters / 10) * 10);
    return `${rounded.toLocaleString(nf)} ${units.m}`;
  }
  return `${(meters / 1000).toLocaleString(nf, {
    maximumFractionDigits: 1,
  })} ${units.km}`;
}

export function formatPrice(amount: number, locale: string): string {
  const n = amount.toLocaleString(numberLocale(locale), {
    maximumFractionDigits: 2,
  });
  return `৳${n}`;
}

// Accepts English or Bengali digits; returns null for anything invalid
export function parseAmount(input: string): number | null {
  const ascii = input
    .trim()
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(ascii)) return null;
  return Number(ascii);
}

export function normalizePhone(input: string): string | null {
  let v = input
    .trim()
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .replace(/[\s-]/g, "");
  if (v.startsWith("+88")) v = v.slice(3);
  else if (v.startsWith("88") && v.length === 13) v = v.slice(2);
  return /^01[3-9]\d{8}$/.test(v) ? v : null;
}

export function formatDateTime(iso: string, locale: string): string {
  return new Date(iso).toLocaleString(numberLocale(locale), {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  });
}

export function formatTimeOfDay(iso: string, locale: string): string {
  return new Date(iso).toLocaleTimeString(numberLocale(locale), {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Dhaka",
  });
}

export function formatDay(iso: string, locale: string): string {
  return new Date(iso).toLocaleDateString(numberLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

export function dayKey(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
}
