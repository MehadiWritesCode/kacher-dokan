"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LoaderCircle, MapPin, Search, X } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { suggestPlaces, type PlaceSuggestion } from "@/lib/utils/geocode";

type Props = {
  getBias: () => { lat: number; lng: number } | null;
  onSelect: (place: PlaceSuggestion) => void;
};

type Status = "idle" | "ok" | "empty" | "error";

export default function PlaceSearch({ getBias, onSelect }: Props) {
  const { t } = useLocale();
  const s = t.shopForm;
  const listId = useId();

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const pickedRef = useRef<string | null>(null);
  const biasRef = useRef(getBias);

  const [query, setQuery] = useState("");
  const [items, setItems] = useState<PlaceSuggestion[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    biasRef.current = getBias;
  });

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  // Debounced lookup
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2 || q === pickedRef.current) return;

    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      try {
        const results = await suggestPlaces(q, biasRef.current(), ctrl.signal);
        setItems(results);
        setStatus(results.length ? "ok" : "empty");
        setActive(-1);
        setOpen(true);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setItems([]);
        setStatus("error");
        setOpen(true);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [query]);

  // Close when clicking outside
  useEffect(() => {
    if (!open) return;
    function onDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function reset() {
    abortRef.current?.abort();
    setLoading(false);
    setItems([]);
    setStatus("idle");
    setOpen(false);
    setActive(-1);
  }

  function onChange(value: string) {
    pickedRef.current = null;
    setQuery(value);
    if (value.trim().length < 2) reset();
  }

  function clear() {
    pickedRef.current = null;
    setQuery("");
    reset();
    inputRef.current?.focus();
  }

  function choose(place: PlaceSuggestion) {
    reset();
    pickedRef.current = place.title;
    setQuery(place.title);
    onSelect(place);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (items.length) {
        setOpen(true);
        setActive((i) => (i + 1) % items.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (items.length) {
        setOpen(true);
        setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
      }
    } else if (e.key === "Enter") {
      if (open && items.length) {
        e.preventDefault();
        choose(items[active >= 0 ? active : 0]);
      }
    } else if (e.key === "Escape" && open) {
      e.stopPropagation();
      setOpen(false);
    }
  }

  const showList = open && status === "ok" && items.length > 0;

  return (
    <div ref={rootRef} className="relative">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 shadow-lg transition focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15">
        <Search className="size-5 shrink-0 text-muted" aria-hidden />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            showList && active >= 0 ? `${listId}-${active}` : undefined
          }
          aria-label={s.searchPlaceholder}
          placeholder={s.searchPlaceholder}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          value={query}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => {
            if (items.length) setOpen(true);
          }}
          className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted/70"
        />
        {loading ? (
          <>
            <LoaderCircle
              className="size-5 shrink-0 animate-spin text-muted"
              aria-hidden
            />
            <span className="sr-only">{s.searching}</span>
          </>
        ) : (
          query && (
            <button
              type="button"
              onClick={clear}
              aria-label={s.clearSearch}
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-foreground/5 hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          )
        )}
      </div>

      {showList && (
        <div
          id={listId}
          role="listbox"
          aria-label={s.location}
          className="absolute inset-x-0 top-full z-10 mt-1.5 max-h-64 overflow-y-auto overscroll-contain rounded-xl border border-border bg-card py-1 shadow-xl"
        >
          {items.map((p, i) => (
            <div
              key={`${p.id}-${i}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(p)}
              className={`flex cursor-pointer items-start gap-3 px-3 py-2.5 ${
                i === active ? "bg-primary/10" : ""
              }`}
            >
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <MapPin className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {p.title}
                </span>
                {p.subtitle && (
                  <span className="block truncate text-xs text-muted">
                    {p.subtitle}
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}

      {open && status === "empty" && (
        <p
          role="status"
          className="absolute inset-x-0 top-full z-10 mt-1.5 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted shadow-xl"
        >
          {s.noResults}
        </p>
      )}
      {open && status === "error" && (
        <p
          role="status"
          className="absolute inset-x-0 top-full z-10 mt-1.5 rounded-xl border border-border bg-card px-4 py-3 text-sm text-danger shadow-xl"
        >
          {s.searchFailed}
        </p>
      )}
    </div>
  );
}
