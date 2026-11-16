const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export function formatKm(meters: number, locale: string): string {
  return (meters / 1000).toLocaleString(locale === "bn" ? "bn-BD" : "en-US", {
    maximumFractionDigits: 1,
  });
}

export function formatPrice(amount: number, locale: string): string {
  const n = amount.toLocaleString(locale === "bn" ? "bn-BD" : "en-US", {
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
