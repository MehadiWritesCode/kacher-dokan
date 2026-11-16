export function formatKm(meters: number, locale: string): string {
  return (meters / 1000).toLocaleString(locale === "bn" ? "bn-BD" : "en-US", {
    maximumFractionDigits: 1,
  });
}
