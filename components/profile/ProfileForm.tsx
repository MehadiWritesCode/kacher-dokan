"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import { Field } from "@/components/ui/Field";
import { FormError, SubmitButton } from "@/components/auth/parts";
import { normalizePhone } from "@/lib/utils/format";

type Props = {
  userId: string;
  initialName: string;
  initialPhone: string;
};

export default function ProfileForm({
  userId,
  initialName,
  initialPhone,
}: Props) {
  const { t } = useLocale();
  const p = t.profile;
  const router = useRouter();

  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [base, setBase] = useState({ name: initialName, phone: initialPhone });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const dirty = name.trim() !== base.name || phone.trim() !== base.phone;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");

    const cleanName = name.trim().replace(/\s+/g, " ");
    if (cleanName.length < 2 || cleanName.length > 80) {
      setError(p.errors.name);
      return;
    }

    let phoneValue: string | null = null;
    if (phone.trim()) {
      phoneValue = normalizePhone(phone);
      if (!phoneValue) {
        setError(p.errors.phone);
        return;
      }
    }

    setSaving(true);
    const { error: err } = await createClient()
      .from("profiles")
      .update({ full_name: cleanName, phone: phoneValue })
      .eq("id", userId);
    setSaving(false);

    if (err) {
      setError(p.errors.save);
      return;
    }

    setName(cleanName);
    setPhone(phoneValue ?? "");
    setBase({ name: cleanName, phone: phoneValue ?? "" });
    setNotice(p.saved);
    // The navbar is a server component, so refresh to show the new name
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      <h2 className="text-base font-semibold">{p.personal}</h2>

      <Field
        label={p.fullName}
        required
        maxLength={80}
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <Field
        label={p.phone}
        hint={p.phoneHint}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder={t.checkout.phonePlaceholder}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />

      <FormError message={error} />
      {notice && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary"
        >
          <CircleCheck className="size-4 shrink-0" aria-hidden />
          {notice}
        </p>
      )}

      <div className="sm:max-w-xs">
        <SubmitButton loading={saving} disabled={!dirty}>
          {p.save}
        </SubmitButton>
      </div>
    </form>
  );
}
