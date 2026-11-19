"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquare, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import Avatar from "@/components/ui/Avatar";
import DeleteChatDialog from "@/components/messages/DeleteChatDialog";
import { formatDateTime } from "@/lib/utils/format";
import type { ConversationRow } from "@/types";

export default function MessagesInbox({
  initial,
}: {
  initial: ConversationRow[];
}) {
  const { t, locale } = useLocale();
  const m = t.messages;
  const nf = locale === "bn" ? "bn-BD" : "en-US";
  const [rows, setRows] = useState<ConversationRow[]>(initial);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function refresh() {
      const { data } = await supabase.rpc("list_conversations");
      if (!cancelled && data) setRows(data as unknown as ConversationRow[]);
    }

    const channel = supabase
      .channel(`inbox-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversations" },
        () => void refresh(),
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold sm:text-3xl">{m.title}</h1>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MessageSquare className="size-7" aria-hidden />
          </div>
          <h2 className="mt-4 text-lg font-semibold">{m.emptyTitle}</h2>
          <p className="mt-1 text-muted">{m.emptyBody}</p>
          <Link
            href="/explore"
            className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition hover:bg-primary-hover"
          >
            {m.browse}
          </Link>
        </div>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => {
            const name = row.as_shop
              ? (row.customer_name ?? m.customer)
              : row.shop_name;
            return (
              <li
                key={row.id}
                className={`flex items-center gap-1 rounded-2xl border bg-card transition hover:border-primary/50 ${
                  row.unread > 0 ? "border-primary/50" : "border-border"
                }`}
              >
                <Link
                  href={`/messages/${row.id}`}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 sm:p-4"
                >
                  <Avatar
                    name={name}
                    src={row.as_shop ? null : row.shop_image_url}
                    className="size-12"
                    textClass="text-lg"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <h2
                          className={`truncate ${
                            row.unread > 0 ? "font-bold" : "font-semibold"
                          }`}
                        >
                          {name}
                        </h2>
                        {row.as_shop && (
                          <span className="shrink-0 rounded-full bg-foreground/10 px-2 py-0.5 text-[11px] font-medium text-muted">
                            {m.customerTag}
                          </span>
                        )}
                      </span>
                      <span className="font-num shrink-0 text-xs text-muted">
                        {formatDateTime(row.last_message_at, locale)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p
                        className={`line-clamp-1 text-sm ${
                          row.unread > 0
                            ? "font-medium text-foreground"
                            : "text-muted"
                        }`}
                      >
                        {row.last_message_preview}
                      </p>
                      {row.unread > 0 && (
                        <span className="font-num flex min-w-5 shrink-0 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold leading-5 text-white">
                          {row.unread.toLocaleString(nf)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => setDeleting(row.id)}
                  aria-label={`${m.deleteChat}: ${name}`}
                  title={m.deleteChat}
                  className="mr-2 flex size-10 shrink-0 items-center justify-center rounded-xl text-muted transition hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger/20"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <DeleteChatDialog
        conversationId={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={(id) => {
          setRows((list) => list.filter((r) => r.id !== id));
          setDeleting(null);
        }}
      />
    </div>
  );
}
