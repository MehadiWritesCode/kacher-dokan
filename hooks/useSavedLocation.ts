"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  LOCATION_EVENT,
  parseLocation,
  readRawLocation,
  type SavedLocation,
} from "@/lib/utils/location";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(LOCATION_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(LOCATION_EVENT, onChange);
  };
}

const getServerSnapshot = () => null;

export function useSavedLocation(): SavedLocation | null {
  const raw = useSyncExternalStore(
    subscribe,
    readRawLocation,
    getServerSnapshot,
  );
  return useMemo(() => parseLocation(raw), [raw]);
}
