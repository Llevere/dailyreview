"use client";

import { useCallback, useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function useLocalStorage<T>(
  key: string,
  defaultValue: T,
  validate?: (val: T) => boolean,
): [T, (val: T) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      try {
        const stored = localStorage.getItem(key);
        if (stored !== null) {
          const parsed = JSON.parse(stored) as T;
          if (!validate || validate(parsed)) return parsed;
        }
      } catch {}
      return defaultValue;
    },
    () => defaultValue,
  );

  const set = useCallback(
    (val: T) => {
      try {
        localStorage.setItem(key, JSON.stringify(val));
        window.dispatchEvent(new StorageEvent("storage", { key }));
      } catch {}
    },
    [key],
  );

  return [value, set];
}
