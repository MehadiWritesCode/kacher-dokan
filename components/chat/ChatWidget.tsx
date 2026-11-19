"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LoaderCircle,
  MapPin,
  MessageCircle,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import RichText from "@/components/chat/RichText";
import { useSavedLocation } from "@/hooks/useSavedLocation";
import { saveLocation } from "@/lib/utils/location";

type Msg = { id: number; role: "user" | "assistant"; content: string };

const MAX_LEN = 500;

export default function ChatWidget({ loggedIn }: { loggedIn: boolean }) {
  const { t, locale } = useLocale();
  const c = t.chat;
  const pathname = usePathname();
  const saved = useSavedLocation();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);

  const idRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Shop owners and admins don't need a shopping assistant,
  // and the floating button would overlap the "Send" button in message threads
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
    if (!text || busy) return;

    setError("");
    const next: Msg[] = [
      ...messages,
      { id: ++idRef.current, role: "user", content: text },
    ];
    setMessages(next);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next
            .slice(-10)
            .map(({ role, content }) => ({ role, content })),
          location: saved ? { lat: saved.lat, lng: saved.lng } : null,
          locale,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        reply?: string;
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
      const reply = data.reply;
      setMessages((list) => [
        ...list,
        { id: ++idRef.current, role: "assistant", content: reply },
      ]);
    } catch {
      setError(c.errors.generic);
    } finally {
      setBusy(false);
    }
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

  function reset() {
    setMessages([]);
    setError("");
    setInput("");
  }

  return (
    <>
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
          className="fixed inset-x-0 bottom-0 z-[60] flex h-[min(85dvh,40rem)] flex-col overflow-hidden rounded-t-2xl border border-border bg-background shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[34rem] sm:w-[24rem] sm:rounded-2xl"
        >
          <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Sparkles className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold">{c.title}</h2>
              <p className="truncate text-xs text-muted">{c.subtitle}</p>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={reset}
                aria-label={c.newChat}
                title={c.newChat}
                className="flex size-8 items-center justify-center rounded-full text-muted transition hover:bg-foreground/5 hover:text-foreground"
              >
                <RotateCcw className="size-4" aria-hidden />
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={c.close}
              title={c.close}
              className="flex size-8 items-center justify-center rounded-full text-muted transition hover:bg-foreground/5 hover:text-foreground"
            >
              <X className="size-5" aria-hidden />
            </button>
          </header>

          {!loggedIn ? (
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
                        className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs font-medium transition hover:border-primary hover:text-primary"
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
                    <div
                      key={m.id}
                      className="max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm bg-card px-3.5 py-2.5 text-sm"
                    >
                      <RichText text={m.content} onLink={closeOnSmallScreens} />
                    </div>
                  ),
                )}

                {busy && (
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
                className="border-t border-border bg-card px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-3"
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
        </div>
      )}
    </>
  );
}
