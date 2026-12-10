// Alternative zones: stay on Kalimdor at 17–23.
// One entry per node. Edit freely: the map, panel and list read straight from here.
import type { RouteNode } from "../types";

export const alternativeNodes: RouteNode[] = [
  {
    id: "k1",
    type: "alt-zone",
    name: "Darkshore to 20",
    label: "Stay: Darkshore",
    levels: [17, 20],
    branch: "kal",
    position: { lane: 80, atLevel: 18 },
    edges: [{ to: "k2", kind: "route", branch: "kal" }],
    summary: "Alternative to the east trip: stay on Kalimdor and work Darkshore north to south, past Ameth'Aran to the Grove of the Ancients and the Twilight camps until 20.",
    details: {
      notes: [
        "No boats or long flights, all Night Elf ground. You give up Hall of Thanes and the Deadmines.",
      ],
    },
    confidence: "classic",
    sources: ["wfg", "tfg"],
  },
  {
    id: "k2",
    type: "alt-zone",
    name: "Ashenvale",
    label: "Stay: Ashenvale",
    levels: [21, 22],
    branch: "kal",
    position: { lane: 80, atLevel: 21 },
    edges: [{ to: "k3", kind: "route", branch: "kal" }],
    summary: "Walk south out of Darkshore past Maestra's Post to Astranaar.",
    details: {
      travel: [
        "First stop: Raene Wolfrunner. /way Ashenvale 36.6 49.6",
        "Flight master Daelyshia. /way Ashenvale 34.4 48.0",
      ],
    },
    confidence: "classic",
    sources: ["wfg", "tfg"],
  },
  {
    id: "k3",
    type: "alt-zone",
    name: "Stonetalon Mountains",
    label: "Stay: Stonetalon",
    levels: [22, 23],
    branch: "kal",
    position: { lane: 80, atLevel: 22.4 },
    edges: [{ to: "wl1", kind: "route", branch: "kal" }],
    summary: "Then the Auberdine boat to Menethil Harbor, where this route rejoins the main road in the Wetlands.",
    details: {  },
    confidence: "route",
    sources: ["tfg"],
  },
];
