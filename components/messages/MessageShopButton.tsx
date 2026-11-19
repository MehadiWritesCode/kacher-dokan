"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";

const btn =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary/40 px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:opacity-60";

export default function MessageShopButton({
  shopId,
  loggedIn,
}: {
  shopId: string;
  loggedIn: boolean;
}) {
  const { t } = useLocale();
  const m = t.messages;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function open() {
    setBusy(true);
    setError("");
    const { data, error: err } = await createClient().rpc(
      "start_conversation",
      { p_shop_id: shopId },
    );
    if (err || !data) {
      setError(m.errors.start);
      setBusy(false);
      return;
    }
    router.push(`/messages/${data}`);
  }

  if (!loggedIn) {
    return (
      <Link href={`/login?next=/shop/${shopId}`} className={btn}>
        <MessageSquare className="size-4" aria-hidden />
        {m.loginToMessage}
      </Link>
    );
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={() => void open()}
        disabled={busy}
        className={btn}
      >
        {busy ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
        ) : (
          <MessageSquare className="size-4" aria-hidden />
        )}
        {m.messageShop}
      </button>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
