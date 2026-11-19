"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LoaderCircle, SendHorizontal, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import Avatar from "@/components/ui/Avatar";
import { inputClass } from "@/components/ui/Field";
import { dayKey, formatDay, formatTimeOfDay } from "@/lib/utils/format";
import type { DirectMessage } from "@/types";
import { useRouter } from "next/navigation";
import DeleteChatDialog from "@/components/messages/DeleteChatDialog";

type Props = {
  conversationId: string;
  meId: string;
  initialMessages: DirectMessage[];
  title: string;
  imageUrl: string | null;
  shopHref?: string;
};

const SELECT = "id, conversation_id, sender_id, body, created_at";

function merge(list: DirectMessage[], incoming: DirectMessage[]) {
  const map = new Map(list.map((m) => [m.id, m]));
  for (const m of incoming) map.set(m.id, m);
  return [...map.values()].sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at),
  );
}

export default function ChatThread({
  conversationId,
  meId,
  initialMessages,
  title,
  imageUrl,
  shopHref,
}: Props) {
  const { t, locale } = useLocale();
  const m = t.messages;
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [messages, setMessages] = useState<DirectMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const endRef = useRef<HTMLDivElement>(null);
  const connectedOnce = useRef(false);

  const markRead = useCallback(() => {
    void createClient().rpc("mark_conversation_read", {
      p_conversation_id: conversationId,
    });
  }, [conversationId]);

  useEffect(() => {
    markRead();
  }, [markRead]);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(
        `thread-${conversationId}-${Math.random().toString(36).slice(2)}`,
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as DirectMessage;
          setMessages((list) => merge(list, [row]));
          if (row.sender_id !== meId) markRead();
        },
      )
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        // After a reconnect, fetch anything missed while offline
        if (connectedOnce.current) {
          void supabase
            .from("messages")
            .select(SELECT)
            .eq("conversation_id", conversationId)
            .order("created_at", { ascending: false })
            .limit(200)
            .then(({ data }) => {
              if (data) {
                setMessages((list) => merge(list, data as DirectMessage[]));
                markRead();
              }
            });
        }
        connectedOnce.current = true;
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [conversationId, meId, markRead]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;

    setSending(true);
    setError("");

    const { data, error: err } = await createClient().rpc("send_message", {
      p_conversation_id: conversationId,
      p_body: text,
    });
    setSending(false);

    if (err || !data) {
      setError(
        err?.message.includes("too many") ? m.errors.tooMany : m.errors.send,
      );
      return;
    }

    setMessages((list) => merge(list, [data as unknown as DirectMessage]));
    setInput("");
  }

  const header = (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar
        name={title}
        src={imageUrl}
        className="size-10"
        textClass="text-base"
      />
      <div className="min-w-0">
        <h1 className="truncate font-semibold">{title}</h1>
        {shopHref && (
          <Link
            href={shopHref}
            className="text-xs font-medium text-primary hover:underline"
          >
            {m.viewShop}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-3xl flex-col sm:py-4">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-border bg-background sm:rounded-2xl sm:border">
        <header className="flex items-center gap-2 border-b border-border bg-card px-3 py-3">
          <Link
            href="/messages"
            aria-label={m.back}
            title={m.back}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-foreground/5 hover:text-foreground"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
          {header}
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            aria-label={m.deleteChat}
            title={m.deleteChat}
            className="ml-auto flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 className="size-5" aria-hidden />
          </button>
        </header>

        <div
          aria-live="polite"
          className="scroll-thin flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 py-4"
        >
          {messages.length === 0 && (
            <p className="py-10 text-center text-sm text-muted">
              {m.startHint}
            </p>
          )}

          {messages.map((msg, i) => {
            const mine = msg.sender_id === meId;
            const prev = messages[i - 1];
            const newDay =
              !prev || dayKey(prev.created_at) !== dayKey(msg.created_at);

            return (
              <Fragment key={msg.id}>
                {newDay && (
                  <div className="font-num py-2 text-center text-xs text-muted">
                    {formatDay(msg.created_at, locale)}
                  </div>
                )}
                <div
                  className={`flex ${mine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 ${
                      mine
                        ? "rounded-tr-sm bg-primary text-primary-foreground"
                        : "rounded-tl-sm bg-card"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words text-sm">
                      {msg.body}
                    </p>
                    <p
                      className={`font-num mt-1 text-right text-[10px] ${
                        mine ? "text-primary-foreground/70" : "text-muted"
                      }`}
                    >
                      {formatTimeOfDay(msg.created_at, locale)}
                    </p>
                  </div>
                </div>
              </Fragment>
            );
          })}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="border-t border-border bg-card px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3"
        >
          {error && (
            <p role="alert" className="mb-2 text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              rows={1}
              value={input}
              maxLength={1000}
              placeholder={m.placeholder}
              aria-label={m.placeholder}
              enterKeyHint="send"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              className={`${inputClass} field-sizing-content max-h-32 min-h-11 resize-none py-2.5`}
            />
            <button
              type="submit"
              disabled={sending || input.trim().length === 0}
              aria-label={m.send}
              title={m.send}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50"
            >
              {sending ? (
                <LoaderCircle className="size-5 animate-spin" aria-hidden />
              ) : (
                <SendHorizontal className="size-5" aria-hidden />
              )}
            </button>
          </div>
        </form>
      </div>
      <DeleteChatDialog
        conversationId={confirmDelete ? conversationId : null}
        onClose={() => setConfirmDelete(false)}
        onDeleted={() => {
          router.push("/messages");
          router.refresh();
        }}
      />
    </div>
  );
}
