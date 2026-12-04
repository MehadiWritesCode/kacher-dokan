"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  History,
  LoaderCircle,
  MapPin,
  Plus,
  SendHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import Modal from "@/components/ui/Modal";
import CartResults from "@/components/chat/CartResults";
import RichText from "@/components/chat/RichText";
import { useAiChats } from "@/hooks/useAiChats";
import { useSavedLocation } from "@/hooks/useSavedLocation";
import { applyCartActions } from "@/lib/chat/apply";
import { formatDateTime } from "@/lib/utils/format";
import { saveLocation } from "@/lib/utils/location";

const MAX_LEN = 500;

type Confirm = { kind: "one"; id: string } | { kind: "all" } | null;

export default function ChatWidget({ userId }: { userId: string | null }) {
  const { t, locale } = useLocale();
  const c = t.chat;
  const pathname = usePathname();
  const saved = useSavedLocation();
  const {
    chats,
    activeId,
    activeChat,
    append,
    patchCart,
    select,
    startNew,
    remove,
    clearAll,
  } = useAiChats(userId);

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"chat" | "history">("chat");
  const [input, setInput] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  // Raw keyboard state: the visible area above the mobile keyboard
  const [kbRaw, setKbRaw] = useState<{ top: number; height: number } | null>(
    null,
  );
  // Derived: when the chat is closed the keyboard state is meaningless
  const kb = open ? kbRaw : null;

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const messages = activeChat?.messages ?? [];
  const busy = pendingId !== null;
  const showBusy = pendingId !== null && pendingId === activeId;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, showBusy, open, view, activeId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // A confirm dialog handles its own Escape
      if (document.querySelector("dialog[open]")) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Mobile keyboard: fit the sheet to the visible area so the header
  // never slides off the top of the screen
  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const small = window.matchMedia("(max-width: 639px)");

    const update = () => {
      const keyboardOpen =
        small.matches && window.innerHeight - vv.height > 120;
      if (!keyboardOpen) {
        setKbRaw(null);
        return;
      }
      const next = {
        top: Math.round(vv.offsetTop),
        height: Math.round(vv.height),
      };
      setKbRaw((prev) =>
        prev && prev.top === next.top && prev.height === next.height
          ? prev
          : next,
      );
      endRef.current?.scrollIntoView({ block: "end" });
    };

    // Initial measurement, deferred so setState isn't called synchronously
    const raf = requestAnimationFrame(update);
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      cancelAnimationFrame(raf);
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      setKbRaw(null);
    };
  }, [open]);

  // Stop the page behind the sheet from scrolling on mobile
  useEffect(() => {
    if (!open || !window.matchMedia("(max-width: 639px)").matches) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (open && view === "chat") inputRef.current?.focus();
  }, [open, view, activeId]);

  // Shop owners, admins and the messaging pages don't need the assistant
  if (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/messages")
  ) {
    return null;
  }

  const onShopPage = pathname.startsWith("/shop/");

  async function send(raw: string) {
    const text = raw.trim().slice(0, MAX_LEN);
    if (!text || busy || !userId) return;

    setError("");
    setInput("");

    // Products the assistant found earlier in this chat, so "add it" works
    const shown = [
      ...new Set(
        messages
          .filter((m) => m.role === "assistant")
          .slice(-3)
          .flatMap((m) => m.shown ?? []),
      ),
    ].slice(0, 15);

    const history = [...messages, { role: "user" as const, content: text }]
      .slice(-10)
      .map(({ role, content }) => ({ role, content }));

    const chatId = append(activeId, [{ role: "user", content: text }]);
    if (!chatId) return;
    setPendingId(chatId);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history,
          location: saved ? { lat: saved.lat, lng: saved.lng } : null,
          shown,
          locale,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        reply?: string;
        shown?: unknown;
        actions?: unknown;
      } | null;

      if (!res.ok || !data?.reply) {
        setError(
          res.status === 401
            ? c.errors.login
            : res.status === 429
              ? c.errors.limit
              : res.status === 503
                ? c.errors.unavailable
                : c.errors.generic,
        );
        return;
      }

      // Goes to the chat that asked, even if the user switched meanwhile
      const cart = applyCartActions(data.actions);
      const shownNow = Array.isArray(data.shown)
        ? data.shown
            .filter((v): v is string => typeof v === "string")
            .slice(0, 15)
        : [];

      append(chatId, [
        {
          role: "assistant",
          content: data.reply,
          cart: cart.length > 0 ? cart : undefined,
          shown: shownNow.length > 0 ? shownNow : undefined,
        },
      ]);
    } catch {
      setError(c.errors.generic);
    } finally {
      setPendingId(null);
    }
  }

  function startNewChat() {
    startNew();
    setView("chat");
    setError("");
    setInput("");
  }

  function openChat(id: string) {
    select(id);
    setView("chat");
    setError("");
  }

  function runConfirm() {
    if (!confirm) return;
    if (confirm.kind === "one") {
      remove(confirm.id);
    } else {
      clearAll();
      setView("chat");
    }
    setConfirm(null);
    setError("");
  }

  function locate() {
    if (!("geolocation" in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        saveLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  function closeOnSmallScreens() {
    if (window.matchMedia("(max-width: 639px)").matches) setOpen(false);
  }

  const iconBtn =
    "flex size-8 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-foreground/5 hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <>
      {/* Launcher */}
      {!open && (
        <div
          className={`fixed right-4 z-50 ${
            onShopPage ? "bottom-24 sm:bottom-5" : "bottom-5"
          }`}
        >
          {/* Keyframes for the orb launcher */}
          <style>{`
      @keyframes orb-spin {
        to { transform: rotate(360deg); }
      }
      @keyframes orb-breathe {
        0%, 100% { opacity: .35; transform: scale(1); }
        50% { opacity: .75; transform: scale(1.25); }
      }
      @keyframes orb-twinkle {
        0%, 100% { transform: scale(1) rotate(0deg); opacity: 1; }
        50% { transform: scale(.82) rotate(15deg); opacity: .8; }
      }
      .orb-spin { animation: orb-spin 5s linear infinite; }
      .orb-breathe { animation: orb-breathe 3.2s ease-in-out infinite; }
      .orb-twinkle { animation: orb-twinkle 2.4s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) {
        .orb-spin, .orb-breathe, .orb-twinkle { animation: none; }
      }
    `}</style>

          <div className="group relative">
            {/* Breathing ambient glow */}
            <span
              aria-hidden
              className="orb-breathe pointer-events-none absolute inset-0 rounded-full bg-primary blur-2xl"
            />

            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={c.open}
              title={c.open}
              className="relative flex items-center gap-3 rounded-full bg-zinc-900/90 p-1.5 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:ring-white/30 active:translate-y-0 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50 sm:pr-5"
            >
              {/* Orb */}
              <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full">
                <span
                  aria-hidden
                  className="orb-spin absolute -inset-3 bg-[conic-gradient(from_0deg,#22c55e,#fbbf24,#14b8a6,#16a34a,#22c55e)] blur-md"
                />
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.55),transparent_55%)]"
                />
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/30"
                />
                <Sparkles
                  className="orb-twinkle relative size-5 text-white drop-shadow"
                  aria-hidden
                />
              </span>

              {/* Online dot */}
              <span className="absolute left-9 top-1 flex size-3">
                <span
                  aria-hidden
                  className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-70 motion-reduce:animate-none"
                />
                <span className="relative inline-flex size-3 rounded-full bg-emerald-400 ring-2 ring-zinc-900" />
              </span>

              {/* Text (desktop only) */}
              <span className="hidden max-w-[11rem] flex-col text-left leading-tight sm:flex">
                <span className="truncate text-sm font-semibold">
                  {c.title}
                </span>
                <span className="truncate text-[11px] text-white/60">
                  {c.subtitle}
                </span>
              </span>
            </button>
          </div>
        </div>
      )}

      {open && (
        <div
          role="dialog"
          aria-label={c.title}
          style={
            kb ? { top: kb.top, height: kb.height, bottom: "auto" } : undefined
          }
          className="fixed inset-x-0 bottom-0 z-[60] flex h-[min(85dvh,40rem)] flex-col overflow-hidden rounded-t-2xl border border-border bg-background shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[34rem] sm:w-[24rem] sm:rounded-2xl"
        >
          <header className="flex items-center gap-2 border-b border-border bg-card px-3 py-3">
            {view === "history" ? (
              <button
                type="button"
                onClick={() => setView("chat")}
                aria-label={c.backToChat}
                title={c.backToChat}
                className={iconBtn}
              >
                <ArrowLeft className="size-5" aria-hidden />
              </button>
            ) : (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Sparkles className="size-5" aria-hidden />
              </span>
            )}

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold">
                {view === "history" ? c.history : c.title}
              </h2>
              {view === "chat" && (
                <p className="truncate text-xs text-muted">{c.subtitle}</p>
              )}
            </div>

            {userId && view === "chat" && (
              <>
                <button
                  type="button"
                  onClick={() => setView("history")}
                  aria-label={c.history}
                  title={c.history}
                  className={iconBtn}
                >
                  <History className="size-5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={startNewChat}
                  disabled={activeId === null}
                  aria-label={c.newChat}
                  title={c.newChat}
                  className={iconBtn}
                >
                  <Plus className="size-5" aria-hidden />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={c.close}
              title={c.close}
              className={iconBtn}
            >
              <X className="size-5" aria-hidden />
            </button>
          </header>

          {!userId ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <h3 className="text-lg font-semibold">{c.loginTitle}</h3>
              <p className="text-sm text-muted">{c.loginBody}</p>
              <Link
                href={`/login?next=${encodeURIComponent(pathname)}`}
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
              >
                {c.loginCta}
              </Link>
            </div>
          ) : view === "history" ? (
            <>
              <div className="scroll-thin flex-1 overflow-y-auto overscroll-contain">
                {chats.length === 0 ? (
                  <p className="px-6 py-12 text-center text-sm text-muted">
                    {c.historyEmpty}
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {chats.map((chat) => (
                      <li
                        key={chat.id}
                        className={`flex items-center gap-1 ${
                          chat.id === activeId ? "bg-primary/5" : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => openChat(chat.id)}
                          className="min-w-0 flex-1 px-4 py-3 text-left transition hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                        >
                          <span className="block truncate text-sm font-medium">
                            {chat.title}
                          </span>
                          <span className="font-num block text-xs text-muted">
                            {formatDateTime(
                              new Date(chat.updatedAt).toISOString(),
                              locale,
                            )}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirm({ kind: "one", id: chat.id })
                          }
                          aria-label={`${c.deleteChat}: ${chat.title}`}
                          title={c.deleteChat}
                          className="mr-2 flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-danger/10 hover:text-danger"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-2 border-t border-border bg-card px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
                {chats.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirm({ kind: "all" })}
                    className="w-full rounded-xl border border-danger/40 px-4 py-2 text-sm font-semibold text-danger transition hover:bg-danger/10"
                  >
                    {c.clearAll}
                  </button>
                )}
                <p className="text-center text-[11px] text-muted">
                  {c.savedLocal}
                </p>
              </div>
            </>
          ) : (
            <>
              {!saved && (
                <div className="flex items-center gap-3 border-b border-border bg-amber-500/10 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-400">
                  <MapPin className="size-4 shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1">{c.locationBanner}</span>
                  <button
                    type="button"
                    onClick={locate}
                    disabled={locating}
                    className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1 font-semibold text-white disabled:opacity-60"
                  >
                    {locating ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-hidden
                      />
                    ) : (
                      c.shareLocation
                    )}
                  </button>
                </div>
              )}

              <div
                aria-live="polite"
                className="scroll-thin flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4"
              >
                <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-card px-3.5 py-2.5 text-sm">
                  {c.welcome}
                </div>

                {messages.length === 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {c.suggestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void send(q)}
                        disabled={busy}
                        className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs font-medium transition hover:border-primary hover:text-primary disabled:opacity-60"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}

                {messages.map((m) =>
                  m.role === "user" ? (
                    <div
                      key={m.id}
                      className="ml-auto max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2.5 text-sm text-primary-foreground"
                    >
                      {m.content}
                    </div>
                  ) : (
                    <div key={m.id} className="max-w-[88%] space-y-2">
                      <div className="whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm bg-card px-3.5 py-2.5 text-sm">
                        <RichText
                          text={m.content}
                          onLink={closeOnSmallScreens}
                        />
                      </div>
                      {m.cart && activeId && (
                        <CartResults
                          results={m.cart}
                          onStatus={(productId, status) =>
                            patchCart(activeId, m.id, productId, status)
                          }
                          onNavigate={closeOnSmallScreens}
                        />
                      )}
                    </div>
                  ),
                )}

                {showBusy && (
                  <div className="flex w-fit items-center gap-2 rounded-2xl rounded-tl-sm bg-card px-3.5 py-2.5 text-sm text-muted">
                    <LoaderCircle className="size-4 animate-spin" aria-hidden />
                    {c.thinking}
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger"
                  >
                    {error}
                  </p>
                )}
                <div ref={endRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(input);
                }}
                className={`border-t border-border bg-card px-3 pt-3 ${
                  kb ? "pb-2" : "pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    maxLength={MAX_LEN}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={c.placeholder}
                    aria-label={c.placeholder}
                    enterKeyHint="send"
                    autoComplete="off"
                    className="min-w-0 flex-1 rounded-xl border border-border bg-input px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted/60 focus:border-primary focus:ring-4 focus:ring-primary/15"
                  />
                  <button
                    type="submit"
                    disabled={busy || input.trim().length === 0}
                    aria-label={c.send}
                    title={c.send}
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50"
                  >
                    <SendHorizontal className="size-5" aria-hidden />
                  </button>
                </div>
                <p className="mt-2 text-center text-[11px] text-muted">
                  {c.disclaimer}
                </p>
              </form>
            </>
          )}

          <Modal
            open={confirm !== null}
            onClose={() => setConfirm(null)}
            title={confirm?.kind === "all" ? c.clearTitle : c.deleteTitle}
            closeLabel={c.close}
          >
            <div className="space-y-5">
              <p className="text-muted">
                {confirm?.kind === "all" ? c.clearBody : c.deleteBody}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setConfirm(null)}
                  className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:bg-foreground/5"
                >
                  {c.cancel}
                </button>
                <button
                  type="button"
                  onClick={runConfirm}
                  className="rounded-xl bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                >
                  {confirm?.kind === "all" ? c.confirmClear : c.confirmDelete}
                </button>
              </div>
            </div>
          </Modal>
        </div>
      )}
    </>
  );
}
