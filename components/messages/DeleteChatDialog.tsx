"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import Modal from "@/components/ui/Modal";

type Props = {
  conversationId: string | null;
  onClose: () => void;
  onDeleted: (id: string) => void;
};

export default function DeleteChatDialog({
  conversationId,
  onClose,
  onDeleted,
}: Props) {
  const { t } = useLocale();
  const m = t.messages;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function close() {
    setError("");
    onClose();
  }

  async function confirm() {
    if (!conversationId) return;
    setBusy(true);
    setError("");
    const { error: err } = await createClient().rpc("clear_conversation", {
      p_id: conversationId,
    });
    setBusy(false);

    if (err) {
      setError(m.errors.deleteFailed);
      return;
    }
    onDeleted(conversationId);
  }

  return (
    <Modal
      open={conversationId !== null}
      onClose={close}
      title={m.deleteTitle}
      closeLabel={t.products.close}
    >
      <div className="space-y-5">
        <p className="text-muted">{m.deleteBody}</p>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={close}
            className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:bg-foreground/5"
          >
            {m.cancel}
          </button>
          <button
            type="button"
            onClick={() => void confirm()}
            disabled={busy}
            className="rounded-xl bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {m.confirmDelete}
          </button>
        </div>
      </div>
    </Modal>
  );
}
