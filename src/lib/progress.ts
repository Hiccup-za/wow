// Progress lives in localStorage only. No accounts, no network.
import { useCallback, useEffect, useState } from "react";
import type { TalentTrack, ZoneRoute } from "../data";

export interface Progress {
  version: 1;
  characterName: string;
  level: number;
  done: string[];
  route: ZoneRoute;
  track: TalentTrack;
}

const KEY = "path-to-60:progress";

export const DEFAULT_PROGRESS: Progress = {
  version: 1,
  characterName: "Maximus Heal",
  level: 12,
  done: ["teld", "tWS", "qRH"],
  route: "east",
  track: "shadow",
};

export const clampLevel = (n: number): number => Math.min(60, Math.max(1, Math.round(Number.isFinite(n) ? n : 1)));

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const p = JSON.parse(raw) as Partial<Progress>;
    return {
      version: 1,
      characterName: typeof p.characterName === "string" ? p.characterName : DEFAULT_PROGRESS.characterName,
      level: clampLevel(Number(p.level ?? DEFAULT_PROGRESS.level)),
      done: Array.isArray(p.done) ? p.done.filter((x): x is string => typeof x === "string") : [],
      route: p.route === "kal" ? "kal" : "east",
      track: p.track === "disc" ? "disc" : "shadow",
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<Progress>(loadProgress);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
    } catch {
      // storage full or blocked (private mode): progress just won't persist
    }
  }, [progress]);

  const update = useCallback((patch: Partial<Progress>) => setProgress((p) => ({ ...p, ...patch })), []);

  const toggleDone = useCallback(
    (id: string) =>
      setProgress((p) => ({ ...p, done: p.done.includes(id) ? p.done.filter((x) => x !== id) : [...p.done, id] })),
    [],
  );

  const markDone = useCallback(
    (ids: string[]) => setProgress((p) => ({ ...p, done: Array.from(new Set([...p.done, ...ids])) })),
    [],
  );

  const reset = useCallback(() => setProgress({ ...DEFAULT_PROGRESS, done: [] }), []);

  return { progress, update, toggleDone, markDone, reset };
}
