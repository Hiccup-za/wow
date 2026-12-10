// What to press on a normal pull, by level and talent build.
// Sources: Timesaver's rotation lists (ts), WowHandbook's levelling habits (hb), Warcraft Tavern's builds (wt).
// A step with `from` needs a spell or talent you get at that level; the list shows it greyed out until then.
import type { TalentTrack } from "./types";
import type { SourceId } from "./sources";

export interface RotationStep {
  text: string;
  /** Level the spell or talent arrives. Leave out if you have it for the whole phase. */
  from?: number;
}

export interface RotationPhase {
  id: string;
  from: number;
  to: number;
  title: string;
  steps: RotationStep[];
  sources: SourceId[];
}

const EARLY: RotationPhase = {
  id: "early",
  from: 1,
  to: 9,
  title: "Smite and wand",
  steps: [
    { text: "Power Word: Shield on yourself before the pull, so hits don't push back your casts.", from: 6 },
    { text: "Open with Smite." },
    { text: "Shadow Word: Pain if the mob will live long enough for it to tick out.", from: 4 },
    { text: "Wand it down: your wand costs no mana and out-damages your spells. Smite until you have one." },
    { text: "Lesser Heal if your health gets low." },
  ],
  sources: ["ts", "hb", "wt"],
};

const DOTS_AND_WAND = (to: number): RotationPhase => ({
  id: "dots-wand",
  from: 10,
  to,
  title: "Mind Blast, DoT, wand",
  steps: [
    { text: "Power Word: Shield on yourself before the pull." },
    { text: "Open with Mind Blast." },
    { text: "Shadow Word: Pain, or spread it over two or three mobs if you can handle them." },
    { text: "Wand them down. Spirit Tap brings your mana back after each kill." },
    { text: "Health at half: refresh the shield, Renew, and keep going rather than stopping for a long heal." },
    { text: "Psychic Scream if too many crowd in, before you try to heal.", from: 14 },
  ],
  sources: ["ts", "hb"],
});

const SHADOWFORM = (from: number): RotationPhase => ({
  id: "shadowform",
  from,
  to: 60,
  title: "Shadowform",
  steps: [
    { text: "Stay in Shadowform. Power Word: Shield on yourself before the pull." },
    { text: "Mind Blast, Shadow Word: Pain, Devouring Plague." },
    { text: "Mind Flay while you have mana, your wand when you're low." },
    { text: "Vampiric Embrace if you need healing: you can't cast heals in Shadowform." },
    { text: "Finish with Shadow Word: Death." },
  ],
  sources: ["ts", "hb"],
});

export const ROTATIONS: Record<TalentTrack, RotationPhase[]> = {
  shadow: [
    EARLY,
    DOTS_AND_WAND(23),
    {
      id: "flay",
      from: 24,
      to: 41,
      title: "Mind Flay and multiple DoTs",
      steps: [
        { text: "Power Word: Shield on yourself before the pull." },
        { text: "Open with Mind Blast." },
        { text: "Shadow Word: Pain on two or three mobs." },
        { text: "Devouring Plague on the toughest one, and Vampiric Embrace from 27." },
        { text: "Mind Flay while you have mana, and let each channel run its full length. Wand when you're low." },
        { text: "Finish with Shadow Word: Death.", from: 32 },
        { text: "Psychic Scream if too many crowd in." },
      ],
      sources: ["hb", "ts", "wt"],
    },
    SHADOWFORM(42),
  ],
  disc: [
    EARLY,
    DOTS_AND_WAND(19),
    {
      id: "disc",
      from: 20,
      to: 39,
      title: "Discipline: shield and wand",
      steps: [
        { text: "Power Word: Shield on yourself before the pull." },
        { text: "Holy Fire only to pull mobs that aren't already running at you: its cast is long." },
        { text: "Shadow Word: Pain, then Mind Blast." },
        { text: "Penance whenever it's off cooldown, to hit or to heal yourself.", from: 35 },
        { text: "Wand to save mana. Weave in Smite if it beats your wand and you have the mana." },
        { text: "Finish low mobs with Shadow Word: Death.", from: 32 },
      ],
      sources: ["ts", "wt"],
    },
    SHADOWFORM(40),
  ],
};

export function rotationAt(track: TalentTrack, level: number): RotationPhase {
  const phases = ROTATIONS[track];
  return phases.find((p) => level >= p.from && level <= p.to) ?? phases[phases.length - 1];
}
