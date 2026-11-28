// js/engine/puzzles.js
// Puzzle definitions and answer-checking logic.
// Pure module — no DOM, no window.

export const PUZZLES = [
  // P1 — Foyer: pick up the brass key (tracked as a solved puzzle on PICK_UP_ITEM)
  {
    id: "foyer_coat_rack_key",
    roomId: "foyer",
    type: "pick_up",
    prompt: "Search the coat rack for anything useful.",
    solution: null, // no answer needed; solved by PICK_UP_ITEM action
    name: "Hidden Key",
  },

  // P2 — Foyer: front door 4-digit code
  {
    id: "foyer_front_door_code",
    roomId: "foyer",
    type: "digit_code",
    name: "Front Door Lock",
    prompt:
      "Four iron digits are set into the door. Enter the combination to unlock it.",
    solution: "7483",
    lockedUntil: [
      "library_glass_case",
      "library_bookcase_order",
      "study_candle_sequence",
      "study_mirror_word",
    ],
  },

  // P3 — Library: use brass key to open glass case
  {
    id: "library_glass_case",
    roomId: "library",
    type: "use_item",
    name: "Locked Glass Case",
    prompt: "The case is locked. Perhaps something in your inventory will help.",
    solution: null, // solved by USE_ITEM action
  },

  // P4 — Library: order the five books
  {
    id: "library_bookcase_order",
    roomId: "library",
    type: "sequence",
    name: "The Ancient Bookcase",
    prompt:
      "Five ancient volumes. The scroll says: \u201cfirst the beast, then the echo, " +
      "then the shadow, then the chronicle, then the primer.\u201d " +
      "Click each book spine in the correct order.",
    solution: "B,E,A,C,D",
    books: [
      { letter: "A", title: "Almanac of Shadows" },
      { letter: "B", title: "Bestiary of the Damned" },
      { letter: "C", title: "Chronicles of Dusk" },
      { letter: "D", title: "Demonology Primer" },
      { letter: "E", title: "Echoes of the Abyss" },
    ],
  },

  // P5 — Study: candle sequence
  {
    id: "study_candle_sequence",
    roomId: "study",
    type: "sequence",
    name: "Five Candelabra",
    prompt:
      "Five unlit candles stand before you. The writing desk note reads: " +
      "\u201cLight them as the clock face read \u2014 hour digit, then each minute " +
      "digit, then the ornamental chime marks.\u201d The clock showed 10:35. " +
      "Ignore zero; the clock bears chime marks at positions 2 and 4.",
    solution: "1,3,5,2,4",
  },

  // P6 — Study: mirror word puzzle
  {
    id: "study_mirror_word",
    roomId: "study",
    type: "word",
    name: "Cracked Mirror",
    prompt:
      "The mirror\u2019s surface bears a word written in reverse: TNEMTRAPED. " +
      "What does the mirror truly show?",
    solution: "department",
  },

  // P6b — Study: iron safe combination (WIN trigger)
  {
    id: "study_safe_combination",
    roomId: "study",
    type: "digit_code",
    name: "Iron Safe",
    prompt:
      "A four-digit dial on the iron safe. The mirror gave you two digits; " +
      "the scroll whispers the other two.",
    solution: "3917",
    lockedUntil: ["study_candle_sequence", "study_mirror_word"],
  },
];

export const PUZZLE_MAP = Object.fromEntries(PUZZLES.map((p) => [p.id, p]));

export const PUZZLE_IDS = new Set(PUZZLES.map((p) => p.id));

/**
 * Normalise a raw player input string.
 * Trims whitespace. For sequence/code types, also strips internal spaces.
 * Always lowercases.
 */
function normalise(raw) {
  if (raw === null || raw === undefined) return "";
  return String(raw).trim().toLowerCase();
}

/**
 * Check whether rawInput is correct for the given puzzle.
 * Returns true | false.
 * Does NOT check lockedUntil — that is the reducer's responsibility.
 */
export function checkAnswer(puzzle, rawInput) {
  if (puzzle.solution === null) return false;

  const input = normalise(rawInput);
  const solution = normalise(puzzle.solution);

  if (puzzle.type === "digit_code") {
    // Must be exact digits, no spaces inside (spaces are removed in normalise, then compared)
    // For digit_code, internal spaces are NOT allowed; only leading/trailing trim
    const trimmed = String(rawInput).trim();
    return trimmed === puzzle.solution;
  }

  if (puzzle.type === "sequence") {
    // Comma-separated; normalise each token and compare order-sensitively
    const inputParts = input.split(",").map((s) => s.trim().toUpperCase());
    const solutionParts = solution.split(",").map((s) => s.trim().toUpperCase());
    if (inputParts.length !== solutionParts.length) return false;
    return inputParts.every((p, i) => p === solutionParts[i]);
  }

  if (puzzle.type === "word") {
    return input === solution;
  }

  return false;
}

/**
 * Check whether a partial sequence input matches the leading prefix of a
 * sequence puzzle's solution. Used for real-time candle/book progress.
 * partialArr is an array of already-entered values (strings or numbers).
 * Returns "correct_so_far" | "wrong" | "complete".
 */
export function checkSequencePrefix(puzzle, partialArr) {
  if (puzzle.type !== "sequence") return "wrong";
  const solutionParts = puzzle.solution.split(",").map((s) => s.trim());
  const inputParts = partialArr.map((v) => String(v).trim());

  for (let i = 0; i < inputParts.length; i++) {
    if (inputParts[i].toUpperCase() !== solutionParts[i].toUpperCase()) {
      return "wrong";
    }
  }
  if (inputParts.length === solutionParts.length) return "complete";
  return "correct_so_far";
}
