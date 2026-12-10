// Progress lives in localStorage only. No accounts, no network.
import { useCallback, useEffect, useState } from "react";
import type { DecisionId, TalentTrack, ZoneRoute } from "../data";
import { checksUpToLevel, type Decided } from "./journey";

export interface Progress {
  version: 2;
  characterName: string;
  /** Ticked step ids, see journey.ts. */
  checked: string[];
  route: ZoneRoute;
  track: TalentTrack;
  decided: Decided;
}

const KEY = "path-to-60:progress";

export const clampLevel = (n: number): number => Math.min(60, Math.max(1, Math.round(Number.isFinite(n) ? n : 1)));

const fresh = (): Progress => ({
  version: 2,
  characterName: "Maximus Heal",
  checked: [],
  route: "east",
  track: "shadow",
  decided: { route: false, track: false },
});

/** Start at level 12, Teldrassil behind you, as in the prototype. */
export function defaultProgress(): Progress {
  const p = fresh();
  return { ...p, checked: checksUpToLevel(p, 12, new Set()).checked };
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultProgress();
    const p = JSON.parse(raw) as Record<string, unknown>;
    const route: ZoneRoute = p.route === "kal" ? "kal" : "east";
    const track: TalentTrack = p.track === "disc" ? "disc" : "shadow";
    const characterName = typeof p.characterName === "string" ? p.characterName : "Maximus Heal";
    if (p.version === 2 && Array.isArray(p.checked)) {
      const d = (p.decided ?? {}) as Partial<Decided>;
      return {
        version: 2,
        characterName,
        checked: p.checked.filter((x): x is string => typeof x === "string"),
        route,
        track,
        decided: { route: d.route === true, track: d.track === true },
      };
    }
    // Version 1 kept a level number: rebuild the ticks up to that level.
    const level = clampLevel(Number(p.level ?? 12));
    const { checked, decided } = checksUpToLevel({ route, track }, level, new Set());
    return { version: 2, characterName, checked, route, track, decided: { route: false, track: false, ...decided } };
  } catch {
    return defaultProgress();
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

  const setName = useCallback((characterName: string) => setProgress((p) => ({ ...p, characterName })), []);

  const toggle = useCallback(
    (id: string) =>
      setProgress((p) => ({ ...p, checked: p.checked.includes(id) ? p.checked.filter((x) => x !== id) : [...p.checked, id] })),
    [],
  );

  const choose = useCallback(<K extends DecisionId>(key: K, value: K extends "route" ? ZoneRoute : TalentTrack) => {
    setProgress((p) => ({ ...p, [key]: value, decided: { ...p.decided, [key]: true } }));
  }, []);

  const jumpToLevel = useCallback((level: number) => {
    setProgress((p) => {
      const { checked, decided } = checksUpToLevel(p, clampLevel(level), new Set(p.checked));
      return { ...p, checked, decided: { route: false, track: false, ...decided } };
    });
  }, []);

  const reset = useCallback(() => setProgress((p) => ({ ...fresh(), characterName: p.characterName })), []);

  return { progress, setName, toggle, choose, jumpToLevel, reset };
}
