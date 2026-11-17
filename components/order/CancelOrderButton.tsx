"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import Modal from "@/components/ui/Modal";

export default function CancelOrderButton({ orderId }: { orderId: string }) {
  const { t } = useLocale();
  const o = t.orders;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    const { error: err } = await createClient().rpc("cancel_my_order", {
      p_id: orderId,
    });
    setBusy(false);
    if (err) {
      setError(o.cancelFailed);
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        className="rounded-xl border border-danger/40 px-4 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger/10"
      >
        {o.cancel}
      </button>

      {open && (
        <Modal
          open
          onClose={() => setOpen(false)}
          title={o.cancelTitle}
          closeLabel={t.products.close}
        >
          <div className="space-y-5">
            <p className="text-muted">{o.cancelBody}</p>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:bg-foreground/5"
              >
                {o.keep}
              </button>
              <button
                type="button"
                onClick={() => void confirm()}
                disabled={busy}
                className="rounded-xl bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {o.cancel}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
