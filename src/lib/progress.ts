// Progress lives in localStorage only. No accounts, no network.
import { useCallback, useEffect, useState } from "react";
import { DECISIONS, type DecisionId, type TalentTrack, type ZoneRoute } from "../data";
import { checksUpToLevel, journeyState, type Decided } from "./journey";

export interface Progress {
  version: 2;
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
  checked: [],
  route: "east",
  track: "shadow",
  decided: { route: false, track: false },
});

/** A new visitor starts at level 1 in Teldrassil. */
export const defaultProgress = fresh;

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultProgress();
    const p = JSON.parse(raw) as Record<string, unknown>;
    const route: ZoneRoute = p.route === "kal" ? "kal" : "east";
    const track: TalentTrack = p.track === "disc" ? "disc" : "shadow";
    if (p.version === 2 && Array.isArray(p.checked)) {
      const d = (p.decided ?? {}) as Partial<Decided>;
      return {
        version: 2,
        checked: p.checked.filter((x): x is string => typeof x === "string"),
        route,
        track,
        decided: { route: d.route === true, track: d.track === true },
      };
    }
    // Version 1 kept a level number: rebuild the ticks up to that level.
    const level = clampLevel(Number(p.level ?? 12));
    const { checked, decided } = checksUpToLevel({ route, track }, level, new Set());
    return { version: 2, checked, route, track, decided: { route: false, track: false, ...decided } };
  } catch {
    return defaultProgress();
  }
}

export type Picks = Partial<Pick<Progress, "route" | "track">>;

/**
 * "I'm already level N": tick every step up to N and untick the rest. Ticked dungeons are kept.
 * `picks` are the choices made on the way, applied first. Going back below a fork clears its choice.
 */
export function jumpProgress(p: Progress, level: number, picks: Picks = {}): Progress {
  const L = clampLevel(level);
  const back = L < journeyState(p, new Set(p.checked)).level;
  const next = { ...p, ...picks };
  const { checked, decided } = checksUpToLevel(next, L, new Set(p.checked));
  const merged: Decided = { ...p.decided, ...decided };
  if (back) for (const d of DECISIONS) if (L < d.level) merged[d.key] = false;
  return { ...next, checked, decided: merged };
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

  const toggle = useCallback(
    (id: string) =>
      setProgress((p) => ({ ...p, checked: p.checked.includes(id) ? p.checked.filter((x) => x !== id) : [...p.checked, id] })),
    [],
  );

  const choose = useCallback(<K extends DecisionId>(key: K, value: K extends "route" ? ZoneRoute : TalentTrack) => {
    setProgress((p) => ({ ...p, [key]: value, decided: { ...p.decided, [key]: true } }));
  }, []);

  const jumpToLevel = useCallback((level: number, picks: Picks = {}) => setProgress((p) => jumpProgress(p, level, picks)), []);

  const reset = useCallback(() => setProgress(fresh()), []);

  return { progress, toggle, choose, jumpToLevel, reset };
}
