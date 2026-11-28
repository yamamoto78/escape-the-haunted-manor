// js/engine/rooms.js
// Pure data: room, hotspot, and item definitions.
// No DOM, no window, no imports from js/ui/.

export const ITEMS = [
  {
    id: "brass_key",
    name: "Brass Key",
    description:
      "An old tarnished key. The bow is shaped like a crescent moon. " +
      "A number is scratched faintly on the shaft — too worn to read.",
    cssClass: "item-brass-key",
    usableOn: ["library_glass_case"],
  },
  {
    id: "riddle_scroll",
    name: "Riddle Scroll",
    description:
      "A rolled parchment tied with black ribbon. It bears a rhyme: " +
      "\u201cFirst comes the beast, then the echo, then the shadow, " +
      "then the chronicle, then the primer.\u201d " +
      "On the reverse, in tiny script: \u2026and the other half is seventeen.",
    cssClass: "item-riddle-scroll",
    usableOn: ["library_bookcase"],
  },
];

export const ITEM_MAP = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export const ROOMS = [
  {
    id: "foyer",
    name: "The Foyer",
    description:
      "You come to your senses in a draughty entrance hall. A single gas lamp " +
      "gutters on the wall. Cobwebs drape the coat rack. At the far end, an " +
      "iron-banded front door stands firmly locked. Something scratched into " +
      "the plaster reads: \u201cLook among the hanging cloaks.\u201d",
    exits: ["library"],
    ambientTrack: "creak",
    hotspots: [
      {
        id: "foyer_portrait",
        label: "Dusty Portrait",
        cssClass: "hotspot-portrait",
        interaction: { type: "examine" },
        description:
          "A heavy gilt frame surrounds the portrait of a stern Victorian " +
          "gentleman. The brass nameplate below is tarnished but legible: it " +
          "reads \u201cVII\u201d in bold Roman numerals. His eyes seem to " +
          "follow you.",
      },
      {
        id: "foyer_clock",
        label: "Grandfather Clock",
        cssClass: "hotspot-clock",
        interaction: { type: "examine" },
        description:
          "A towering grandfather clock, its pendulum still. The face is " +
          "cracked down the middle. The hour hand points to X and the minute " +
          "hand to VII. A second, fractured hand \u2014 clearly broken \u2014 " +
          "lies across IV. At the base of the clock, an ornamental \u201c8\u201d " +
          "is carved, and two small chime-mark rosettes sit at positions 2 and 4 " +
          "on the dial.",
      },
      {
        id: "foyer_coat_rack",
        label: "Coat Rack",
        cssClass: "hotspot-coat-rack",
        interaction: {
          type: "pick_up",
          puzzleId: "foyer_coat_rack_key",
          itemProduced: "brass_key",
        },
        description:
          "A wrought-iron coat rack draped in dusty cloaks. Three iron hooks " +
          "jut outward. As you push aside the cloaks, something cold and metal " +
          "falls to the floor — a brass key.",
      },
      {
        id: "foyer_front_door",
        label: "Front Door",
        cssClass: "hotspot-front-door",
        interaction: {
          type: "puzzle",
          puzzleId: "foyer_front_door_code",
          lockedUntil: [
            "library_glass_case",
            "library_bookcase_order",
            "study_candle_sequence",
            "study_mirror_word",
          ],
        },
        description:
          "Massive oak and iron. Four iron digits are recessed into the door, " +
          "each one turnable. A chain and padlock reinforce the latch. This is " +
          "your way out.",
      },
      {
        id: "foyer_exit_library",
        label: "Go to Library",
        cssClass: "hotspot-exit",
        interaction: { type: "navigate", roomId: "library" },
        description: "A corridor leads deeper into the manor.",
      },
    ],
  },
  {
    id: "library",
    name: "The Library",
    description:
      "Floor-to-ceiling shelves loom over you, crammed with leather-bound " +
      "volumes. The smell of old paper and candle wax is thick. A glass-fronted " +
      "case in the corner is locked shut. Near the writing desk a half-burnt " +
      "candle illuminates a single sheet of paper.",
    exits: ["foyer", "study"],
    ambientTrack: "creak",
    hotspots: [
      {
        id: "library_bookcase",
        label: "Ancient Bookcase",
        cssClass: "hotspot-bookcase",
        interaction: {
          type: "puzzle",
          puzzleId: "library_bookcase_order",
          itemRequired: "riddle_scroll",
        },
        description:
          "Five ancient volumes lean against each other in disarray: " +
          "\u201cAlmanac of Shadows,\u201d \u201cBestiary of the Damned,\u201d " +
          "\u201cChronicles of Dusk,\u201d \u201cDemonology Primer,\u201d and " +
          "\u201cEchoes of the Abyss.\u201d A faded label above reads: " +
          "\u201cOrder reveals the way.\u201d",
      },
      {
        id: "library_glass_case",
        label: "Locked Glass Case",
        cssClass: "hotspot-glass-case",
        interaction: {
          type: "use_item",
          puzzleId: "library_glass_case",
          itemRequired: "brass_key",
          itemConsumed: "brass_key",
          itemProduced: "riddle_scroll",
        },
        description:
          "A slender glass-and-brass display case, locked with a small keyhole. " +
          "Inside you can make out a rolled parchment tied with black ribbon.",
      },
      {
        id: "library_writing_desk",
        label: "Writing Desk",
        cssClass: "hotspot-writing-desk",
        interaction: {
          type: "examine",
          lockedUntil: "library_bookcase_order",
        },
        description:
          "A leather-topped writing desk. After you ordered the bookcase, a " +
          "hidden drawer sprang open. Inside is a folded note in spidery " +
          "handwriting: \u201cLight them as the clock face read \u2014 hour " +
          "digit, then each minute digit, then the ornamental chime marks. " +
          "The clock showed 10:35. Ignore zero; the clock bears chime marks " +
          "at positions 2 and 4.\u201d",
      },
      {
        id: "library_exit_foyer",
        label: "Go to Foyer",
        cssClass: "hotspot-exit",
        interaction: { type: "navigate", roomId: "foyer" },
        description: "Back to the entrance hall.",
      },
      {
        id: "library_exit_study",
        label: "Go to Study",
        cssClass: "hotspot-exit hotspot-exit-study",
        interaction: {
          type: "navigate",
          roomId: "study",
          lockedUntil: "library_bookcase_order",
        },
        description: "A passage behind the bookcase leads to the study.",
      },
    ],
  },
  {
    id: "study",
    name: "The Study",
    description:
      "The study is cold and still. Five tall candelabra stand in a row before " +
      "a stone fireplace, each candle unlit. A cracked mirror hangs above the " +
      "mantelpiece, its surface mottled with age. In the corner, an iron safe " +
      "sits on a wooden plinth, its dial gleaming.",
    exits: ["library"],
    ambientTrack: "creak",
    hotspots: [
      {
        id: "study_candelabra",
        label: "Five Candelabra",
        cssClass: "hotspot-candelabra",
        interaction: {
          type: "puzzle",
          puzzleId: "study_candle_sequence",
        },
        description:
          "Five tall iron candelabra stand in a perfect row. Each holds a " +
          "single taper, cold and unlit. Someone has scratched numbers 1 " +
          "through 5 onto the base of each stand.",
      },
      {
        id: "study_mirror",
        label: "Cracked Mirror",
        cssClass: "hotspot-mirror",
        interaction: {
          type: "puzzle",
          puzzleId: "study_mirror_word",
        },
        description:
          "A tall mirror in a tarnished silver frame, cracked diagonally. " +
          "On its surface, written in something dark, is a word in reverse: " +
          "TNEMTRAPED. Your own reflection stares back, expectant.",
      },
      {
        id: "study_safe",
        label: "Iron Safe",
        cssClass: "hotspot-safe",
        interaction: {
          type: "puzzle",
          puzzleId: "study_safe_combination",
          lockedUntil: ["study_candle_sequence", "study_mirror_word"],
        },
        description:
          "A squat iron safe on a wooden plinth. Its dial is polished bright " +
          "despite the dust everywhere else. Four digits must be entered to " +
          "release the latch.",
      },
      {
        id: "study_exit_library",
        label: "Go to Library",
        cssClass: "hotspot-exit",
        interaction: { type: "navigate", roomId: "library" },
        description: "Back through the bookcase passage.",
      },
    ],
  },
];

export const ROOM_MAP = Object.fromEntries(ROOMS.map((r) => [r.id, r]));

export const HOTSPOT_MAP = (() => {
  const map = {};
  for (const room of ROOMS) {
    for (const hs of room.hotspots) {
      map[hs.id] = hs;
    }
  }
  return map;
})();
