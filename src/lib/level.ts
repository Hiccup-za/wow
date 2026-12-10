// Levels, and the level a skeleton guide remembers. No route data here, so any guide can use it.
import { useCallback, useState } from "react";

export const clampLevel = (n: number): number => Math.min(60, Math.max(1, Math.round(Number.isFinite(n) ? n : 1)));

const storageKey = (pairing: string) => `guide:${pairing}:level`;

function loadLevel(pairing: string): number {
  try {
    return clampLevel(Number(localStorage.getItem(storageKey(pairing)) ?? 1));
  } catch {
    return 1;
  }
}

/** The level a guide without a route yet is at, kept in localStorage per pairing. */
export function useGuideLevel(pairing: string) {
  const [level, setLevelState] = useState(() => loadLevel(pairing));
  const setLevel = useCallback(
    (n: number) => {
      const L = clampLevel(n);
      setLevelState(L);
      try {
        localStorage.setItem(storageKey(pairing), String(L));
      } catch {
        // Private mode or storage full: the level still changes for this visit.
      }
    },
    [pairing],
  );
  const reset = useCallback(() => setLevel(1), [setLevel]);
  return { level, setLevel, reset };
}
