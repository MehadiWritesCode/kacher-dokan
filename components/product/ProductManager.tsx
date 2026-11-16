"use client";

import { useMemo, useState } from "react";
import { Package, Plus, Search, SearchX, TriangleAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import Modal from "@/components/ui/Modal";
import { inputClass } from "@/components/ui/Field";
import ProductCard from "@/components/product/ProductCard";
import ProductForm from "@/components/product/ProductForm";
import { CATEGORY_KEYS } from "@/lib/constants/products";
import type { Tables } from "@/types/database";

type Product = Tables<"products">;
type StockFilter = "all" | "in" | "out";

type Props = {
  shopId: string;
  initialProducts: Product[];
};

export default function ProductManager({ shopId, initialProducts }: Props) {
  const { t, locale } = useLocale();
  const p = t.products;

  const [items, setItems] = useState<Product[]>(initialProducts);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState<StockFilter>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (q && !i.name.toLowerCase().includes(q)) return false;
      if (category && i.category !== category) return false;
      if (stock === "in" && !i.in_stock) return false;
      if (stock === "out" && i.in_stock) return false;
      return true;
    });
  }, [items, query, category, stock]);

  const count = items.length.toLocaleString(
    locale === "bn" ? "bn-BD" : "en-US",
  );

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setFormOpen(true);
  }

  function onSaved(saved: Product) {
    setItems((list) =>
      list.some((i) => i.id === saved.id)
        ? list.map((i) => (i.id === saved.id ? saved : i))
        : [saved, ...list],
    );
    setFormOpen(false);
  }

  async function toggleStock(product: Product) {
    const next = !product.in_stock;
    setError("");
    setItems((list) =>
      list.map((i) => (i.id === product.id ? { ...i, in_stock: next } : i)),
    );

    const { error: err } = await createClient()
      .from("products")
      .update({ in_stock: next })
      .eq("id", product.id);

    if (err) {
      setItems((list) =>
        list.map((i) =>
          i.id === product.id ? { ...i, in_stock: product.in_stock } : i,
        ),
      );
      setError(p.errors.toggleFailed);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    setError("");

    const { error: err } = await createClient()
      .from("products")
      .delete()
      .eq("id", deleting.id);

    setDeleteBusy(false);
    if (err) {
      setError(p.errors.deleteFailed);
      setDeleting(null);
      return;
    }
    const id = deleting.id;
    setItems((list) => list.filter((i) => i.id !== id));
    setDeleting(null);
  }

  const filters: { value: StockFilter; label: string }[] = [
    { value: "all", label: p.filter.all },
    { value: "in", label: p.filter.inStock },
    { value: "out", label: p.filter.outOfStock },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{p.title}</h1>
          <p className="font-num text-muted">{p.count.replace("{n}", count)}</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
        >
          <Plus className="size-4" aria-hidden />
          {p.add}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={p.searchPlaceholder}
                aria-label={p.searchPlaceholder}
                className={`${inputClass} pl-11`}
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label={p.form.category}
              className={`${inputClass} sm:w-56`}
            >
              <option value="">{p.allCategories}</option>
              {CATEGORY_KEYS.map((k) => (
                <option key={k} value={k}>
                  {p.categories[k]}
                </option>
              ))}
            </select>
          </div>

          <div role="group" className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={stock === f.value}
                onClick={() => setStock(f.value)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                  stock === f.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:border-primary hover:text-primary"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Package className="size-7" aria-hidden />
          </div>
          <h2 className="mt-4 text-lg font-semibold">{p.emptyTitle}</h2>
          <p className="mx-auto mt-1 max-w-sm text-muted">{p.emptyBody}</p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition hover:bg-primary-hover"
          >
            <Plus className="size-4" aria-hidden />
            {p.add}
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-6 py-12 text-center text-muted">
          <SearchX className="size-8" aria-hidden />
          <p>{p.noMatch}</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onToggleStock={() => void toggleStock(product)}
              onEdit={() => openEdit(product)}
              onDelete={() => setDeleting(product)}
            />
          ))}
        </ul>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? p.form.editTitle : p.form.addTitle}
        closeLabel={p.close}
      >
        <ProductForm
          key={editing?.id ?? "new"}
          shopId={shopId}
          product={editing}
          onSaved={onSaved}
          onCancel={() => setFormOpen(false)}
        />
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={p.deleteTitle}
        closeLabel={p.close}
      >
        {deleting && (
          <div className="space-y-5">
            <p className="text-muted">
              {p.deleteBody.replace("{name}", deleting.name)}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="rounded-xl border border-border bg-card px-4 py-2.5 font-semibold transition hover:bg-foreground/5"
              >
                {p.cancel}
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={deleteBusy}
                className="rounded-xl bg-danger px-4 py-2.5 font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {p.delete}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
