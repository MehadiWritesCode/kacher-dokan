"use client";

import { useCallback, useSyncExternalStore } from "react";

const KEY = "kacher-dokan:order-sound";
const EVENT = "kacher-dokan:order-sound-change";

let memory: string | null = null;

function read(): string | null {
  try {
    const value = localStorage.getItem(KEY);
    if (value !== null) return value;
  } catch {
    // Storage unavailable, fall back to memory
  }
  return memory;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function useSoundPref(): [boolean, (next: boolean) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => null);

  const set = useCallback((next: boolean) => {
    memory = next ? "1" : "0";
    try {
      localStorage.setItem(KEY, memory);
    } catch {
      // Memory copy is used instead
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [raw === "1", set];
}
