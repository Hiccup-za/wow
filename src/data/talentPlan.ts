// Talent point per level for each build. Sources: WowHandbook talents (hbt), Timesaver (ts), Mobalytics (mob).
// One row per run of levels; the rank at level L is firstRank + (L - from).
import type { TalentRun } from "./types";

/** Spirit Tap is a 20% chance per rank to proc on a kill. */
const spiritTap = (rank: number) => `${rank * 20}% chance per kill`;

export const SHADOW_PLAN: TalentRun[] = [
  { from: 10, to: 11, talent: "Wand Specialization", maxRank: 2, firstRank: 1 },
  { from: 12, to: 16, talent: "Spirit Tap", maxRank: 5, firstRank: 1, perRank: spiritTap },
  { from: 17, to: 18, talent: "Improved Shadow Word: Pain", maxRank: 2, firstRank: 1 },
  { from: 19, to: 21, talent: "Shadow Focus", maxRank: 5, firstRank: 1 },
  { from: 22, to: 23, talent: "Shadow Reach", maxRank: 2, firstRank: 1 },
  { from: 24, to: 24, talent: "Mind Flay", maxRank: 1, firstRank: 1 },
  { from: 25, to: 26, talent: "Improved Mind Flay", maxRank: 2, firstRank: 1 },
  { from: 27, to: 27, talent: "Vampiric Embrace", maxRank: 1, firstRank: 1 },
  { from: 28, to: 30, talent: "Shadow Weaving", maxRank: 3, firstRank: 1 },
  { from: 31, to: 31, talent: "Shadow Focus", maxRank: 5, firstRank: 4 },
  { from: 32, to: 32, talent: "Silence", maxRank: 1, firstRank: 1 },
  { from: 33, to: 34, talent: "Devouring Contagion", maxRank: 2, firstRank: 1 },
  { from: 35, to: 35, talent: "Shadow Focus", maxRank: 5, firstRank: 5 },
  { from: 36, to: 36, talent: "Improved Mind Blast", maxRank: 5, firstRank: 1 },
  { from: 37, to: 41, talent: "Darkness", maxRank: 5, firstRank: 1 },
  { from: 42, to: 42, talent: "Shadowform", maxRank: 1, firstRank: 1 },
  { from: 43, to: 47, talent: "Twin Disciplines", maxRank: 5, firstRank: 1 },
  { from: 48, to: 50, talent: "Mental Strength", maxRank: 5, firstRank: 1 },
  { from: 51, to: 53, talent: "Improved Power Word: Shield", maxRank: 3, firstRank: 1 },
  { from: 54, to: 56, talent: "Meditation", maxRank: 3, firstRank: 1 },
  { from: 57, to: 59, talent: "Twilight Focus", maxRank: 3, firstRank: 1 },
  { from: 60, to: 60, talent: "Soul Warding", maxRank: 1, firstRank: 1 },
];

export const DISC_PLAN: TalentRun[] = [
  { from: 10, to: 11, talent: "Wand Specialization", maxRank: 2, firstRank: 1 },
  { from: 12, to: 16, talent: "Spirit Tap", maxRank: 5, firstRank: 1, perRank: spiritTap },
  { from: 17, to: 19, talent: "Twin Disciplines", maxRank: 5, firstRank: 1 },
  { from: 20, to: 20, talent: "Holy Precision", maxRank: 3, firstRank: 1 },
  { from: 21, to: 22, talent: "Twin Disciplines", maxRank: 5, firstRank: 4 },
  { from: 23, to: 24, talent: "Mental Strength", maxRank: 5, firstRank: 1 },
  { from: 25, to: 25, talent: "Inner Focus", maxRank: 1, firstRank: 1 },
  { from: 26, to: 28, talent: "Meditation", maxRank: 3, firstRank: 1 },
  { from: 29, to: 31, talent: "Mental Agility", maxRank: 3, firstRank: 1 },
  { from: 32, to: 34, talent: "Improved Power Word: Shield", maxRank: 3, firstRank: 1 },
  { from: 35, to: 35, talent: "Penance", maxRank: 1, firstRank: 1 },
  { from: 36, to: 37, talent: "Improved Shadow Word: Pain", maxRank: 2, firstRank: 1 },
  { from: 38, to: 38, talent: "Soul Warding", maxRank: 1, firstRank: 1 },
  { from: 39, to: 39, talent: "Renewed Hope", maxRank: 5, firstRank: 1 },
  { from: 40, to: 40, talent: "Respec to Shadow; Shadowform is the 31st point", maxRank: 0, firstRank: 0 },
  { from: 41, to: 42, talent: "Wand Specialization", maxRank: 2, firstRank: 1 },
  { from: 43, to: 47, talent: "Twin Disciplines", maxRank: 5, firstRank: 1 },
  { from: 48, to: 50, talent: "Mental Strength", maxRank: 5, firstRank: 1 },
  { from: 51, to: 51, talent: "Inner Focus", maxRank: 1, firstRank: 1 },
  { from: 52, to: 54, talent: "Meditation", maxRank: 3, firstRank: 1 },
  { from: 55, to: 57, talent: "Mental Agility", maxRank: 3, firstRank: 1 },
  { from: 58, to: 59, talent: "Dark Inspiration", maxRank: 5, firstRank: 4 },
  { from: 60, to: 60, talent: "Shadow Focus", maxRank: 5, firstRank: 4 },
];
