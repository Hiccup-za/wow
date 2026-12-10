// New spells at the Priest trainer, by level. Source: the prototype (Timesaver and WowHandbook).
export const TRAINER_SPELLS: Record<number, string> = {
  1: "Power Word: Fortitude, Lesser Heal, Smite",
  4: "Shadow Word: Pain",
  6: "Power Word: Shield",
  8: "Renew, Fade",
  10: "Mind Blast, Resurrection; Starshards from the class quest",
  12: "Inner Fire",
  14: "Psychic Scream (your escape button), Cure Disease",
  16: "Heal",
  18: "Dispel Magic",
  20: "Holy Fire, Flash Heal, Devouring Plague, Fear Ward, Mind Soothe, Shackle Undead; Elune's Grace from the class quest",
  22: "Mind Vision",
  24: "Mana Burn",
  30: "Divine Spirit, Prayer of Healing, Mind Control, Shadow Protection",
  32: "Shadow Word: Death, Abolish Disease",
  34: "Levitate",
  40: "Greater Heal",
  48: "Prayer of Fortitude",
  56: "Prayer of Shadow Protection",
  60: "Prayer of Spirit",
};

/** Levels with a new rank of Shadow Word: Pain. */
export const SWP_RANK_LEVELS = [4, 10, 18, 26, 34, 42, 50, 58];
