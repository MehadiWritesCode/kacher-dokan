"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  icon: ReactNode;
  busy?: boolean;
  error?: string;
  tone?: "danger" | "primary";
};

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  icon,
  busy = false,
  error = "",
  tone = "danger",
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
    } else if (!open && dialog.open) {
      dialog.close();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isDanger = tone === "danger";

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClose={onClose}
      onCancel={(e) => {
        // busy thakle Esc diye bondho kora jabe na
        if (busy) e.preventDefault();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      className="confirm-dialog m-0 mt-auto w-full max-w-none overflow-hidden rounded-t-3xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-sm sm:rounded-3xl"
    >
      <div className="flex flex-col items-center px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 text-center sm:pt-7">
        {/* mobile bottom-sheet handle */}
        <div
          aria-hidden
          className="mb-5 h-1 w-10 rounded-full bg-border sm:hidden"
        />

        <div
          className={`flex size-14 items-center justify-center rounded-full ring-8 ${
            isDanger
              ? "bg-danger/10 text-danger ring-danger/5"
              : "bg-primary/10 text-primary ring-primary/5"
          }`}
        >
          {icon}
        </div>

        <h2 id={titleId} className="mt-5 text-lg font-semibold">
          {title}
        </h2>
        <p id={descId} className="mt-1.5 text-sm leading-relaxed text-muted">
          {description}
        </p>

        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="mt-6 grid w-full grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-4 disabled:opacity-60 ${
              isDanger
                ? "bg-danger text-white focus-visible:ring-danger/30"
                : "bg-primary text-primary-foreground focus-visible:ring-primary/30"
            }`}
          >
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
