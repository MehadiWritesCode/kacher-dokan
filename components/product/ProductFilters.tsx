"use client";

import { ChevronDown } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { inputClass } from "@/components/ui/Field";
import type { CategoryKey } from "@/lib/constants/products";

type Props = {
  category: string;
  onCategory: (value: string) => void;
  categories: CategoryKey[];
  counts: Record<string, number>;
  total: number;
};

export default function ProductFilters({
  category,
  onCategory,
  categories,
  counts,
  total,
}: Props) {
  const { t, locale } = useLocale();
  const nf = locale === "bn" ? "bn-BD" : "en-US";

  if (categories.length === 0) return null;

  return (
    <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
      <select
        value={category}
        onChange={(e) => onCategory(e.target.value)}
        aria-label={t.products.form.category}
        className={`${inputClass} cursor-pointer appearance-none truncate pr-10`}
      >
        <option value="">
          {t.products.allCategories} ({total.toLocaleString(nf)})
        </option>
        {categories.map((k) => (
          <option key={k} value={k}>
            {t.products.categories[k]} ({(counts[k] ?? 0).toLocaleString(nf)})
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
    </div>
  );
}
