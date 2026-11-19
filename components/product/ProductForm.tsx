"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import { Field, inputClass } from "@/components/ui/Field";
import Switch from "@/components/ui/Switch";
import { FormError, SubmitButton } from "@/components/auth/parts";
import { compressImage } from "@/lib/utils/image";
import { parseAmount } from "@/lib/utils/format";
import { CATEGORY_KEYS, UNIT_KEYS } from "@/lib/constants/products";
import type { Tables } from "@/types/database";

type Product = Tables<"products">;

type Props = {
  shopId: string;
  product: Product | null;
  onSaved: (product: Product) => void;
  onCancel: () => void;
};

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export default function ProductForm({
  shopId,
  product,
  onSaved,
  onCancel,
}: Props) {
  const { t } = useLocale();
  const f = t.products.form;
  const e = t.products.errors;
  const descId = useId();
  const unitId = useId();
  const catId = useId();

  const [name, setName] = useState(product?.name ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [stock, setStock] = useState(
    product?.stock_qty != null ? String(product.stock_qty) : "",
  );
  const stockZero = stock.trim() !== "" && parseAmount(stock) === 0;

  const [unit, setUnit] = useState<string>(product?.unit ?? "piece");
  const [category, setCategory] = useState(product?.category ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [inStock, setInStock] = useState(product?.in_stock ?? true);

  const [photoUrl, setPhotoUrl] = useState<string | null>(
    product?.image_url ?? null,
  );
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const preview = useMemo(
    () => (photoFile ? URL.createObjectURL(photoFile) : null),
    [photoFile],
  );
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const shownPhoto = preview ?? photoUrl;

  function onPhotoInput(ev: React.ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setError(e.imageType);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(e.imageTooBig);
      return;
    }
    setError("");
    setPhotoFile(file);
  }

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setError("");

    if (name.trim().length < 1) {
      setError(e.nameRequired);
      return;
    }
    const amount = parseAmount(price);
    if (amount === null || amount > 1000000) {
      setError(e.priceInvalid);
      return;
    }
    let stockQty: number | null = null;
    if (stock.trim() !== "") {
      const parsedStock = parseAmount(stock);
      if (
        parsedStock === null ||
        !Number.isInteger(parsedStock) ||
        parsedStock > 100000
      ) {
        setError(e.stockInvalid);
        return;
      }
      stockQty = parsedStock;
    }

    setSaving(true);
    const supabase = createClient();

    try {
      let imageUrl = photoUrl;

      if (photoFile) {
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) throw new Error("Not signed in");

        const { blob, ext } = await compressImage(photoFile, 1024, 0.8);
        const path = `${auth.user.id}/${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(path, blob, {
            contentType: blob.type,
            cacheControl: "31536000",
          });
        if (uploadError) {
          setError(e.uploadFailed);
          return;
        }
        imageUrl = supabase.storage.from("product-images").getPublicUrl(path)
          .data.publicUrl;
      }

      const payload = {
        name: name.trim(),
        price: amount,
        unit,
        category: category || null,
        description: description.trim() || null,
        image_url: imageUrl,
        stock_qty: stockQty,
        in_stock: stockQty === 0 ? false : inStock,
      };

      const res = product
        ? await supabase
            .from("products")
            .update(payload)
            .eq("id", product.id)
            .select()
            .single()
        : await supabase
            .from("products")
            .insert({ ...payload, shop_id: shopId })
            .select()
            .single();

      if (res.error || !res.data) {
        setError(e.saveFailed);
        return;
      }
      onSaved(res.data);
    } catch {
      setError(e.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field
        label={f.name}
        required
        maxLength={120}
        placeholder={f.namePlaceholder}
        value={name}
        onChange={(ev) => setName(ev.target.value)}
      />

      <div className="grid grid-cols-2 gap-3">
        <Field
          label={f.stock}
          hint={f.stockHint}
          inputMode="numeric"
          autoComplete="off"
          placeholder={f.stockPlaceholder}
          value={stock}
          onChange={(ev) => setStock(ev.target.value)}
        />
        <div className="space-y-1.5">
          <label htmlFor={unitId} className="block text-sm font-medium">
            {f.unit}
          </label>
          <select
            id={unitId}
            value={unit}
            onChange={(ev) => setUnit(ev.target.value)}
            className={inputClass}
          >
            {UNIT_KEYS.map((k) => (
              <option key={k} value={k}>
                {t.products.units[k]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={catId} className="block text-sm font-medium">
          {f.category}
        </label>
        <select
          id={catId}
          value={category}
          onChange={(ev) => setCategory(ev.target.value)}
          className={inputClass}
        >
          <option value="">{f.noCategory}</option>
          {CATEGORY_KEYS.map((k) => (
            <option key={k} value={k}>
              {t.products.categories[k]}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={descId} className="block text-sm font-medium">
          {f.description}
        </label>
        <textarea
          id={descId}
          rows={3}
          maxLength={300}
          value={description}
          onChange={(ev) => setDescription(ev.target.value)}
          className={`${inputClass} resize-y`}
        />
        <p className="text-xs text-muted">{f.descriptionHint}</p>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">{f.photo}</p>
        <div className="flex items-center gap-4">
          <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-input text-muted">
            {shownPhoto ? (
              // Plain img: the preview may be a local blob URL
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shownPhoto} alt="" className="size-full object-cover" />
            ) : (
              <ImagePlus className="size-7" aria-hidden />
            )}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium transition hover:border-primary hover:text-primary focus-within:ring-4 focus-within:ring-primary/20">
                <ImagePlus className="size-4" aria-hidden />
                {shownPhoto ? f.changePhoto : f.choosePhoto}
                <input
                  type="file"
                  accept={ACCEPTED.join(",")}
                  onChange={onPhotoInput}
                  className="sr-only"
                />
              </label>
              {shownPhoto && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoFile(null);
                    setPhotoUrl(null);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-danger transition hover:bg-danger/10"
                >
                  <Trash2 className="size-4" aria-hidden />
                  {f.removePhoto}
                </button>
              )}
            </div>
            <p className="text-xs text-muted">{f.photoHint}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
        <span className="text-sm font-medium">{f.stockLabel}</span>
        <Switch
          checked={inStock && !stockZero}
          onChange={setInStock}
          label={f.stockLabel}
          disabled={stockZero}
        />
      </div>

      <FormError message={error} />

      <div className="grid grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-border bg-card px-4 py-2.5 font-semibold transition hover:bg-foreground/5"
        >
          {t.products.cancel}
        </button>
        <SubmitButton loading={saving}>{f.save}</SubmitButton>
      </div>
    </form>
  );
}
