// js/engine/hints.js
// Hint bank and selection logic.
// Pure module — no DOM, no window.

export const HINTS = [
  {
    id: "hint_foyer_clues",
    text:
      "Three things in this very room tell you the numbers. Look at the portrait " +
      "nameplate \u2014 it speaks in Roman numerals. Count the hooks on the coat " +
      "rack. And study both hands of the grandfather clock.",
    relevantPuzzles: ["foyer_front_door_code"],
    roomId: "foyer",
  },
  {
    id: "hint_library_scroll",
    text:
      "The scroll in the locked glass case speaks plainly \u2014 it names each " +
      "book by creature or subject. The passage to the Study will not open until " +
      "every book stands in its ordained place. The beast comes before the echo.",
    relevantPuzzles: ["library_bookcase_order"],
    roomId: "library",
  },
  {
    id: "hint_study_safe",
    text:
      "The cracked mirror gave you two digits; the rolled scroll whispers the " +
      "other two on its reverse. Put them together \u2014 mirror first, scroll " +
      "second \u2014 and the safe will yield.",
    relevantPuzzles: ["study_safe_combination"],
    roomId: "study",
  },
];

export const HINT_MAP = Object.fromEntries(HINTS.map((h) => [h.id, h]));

// Puzzle IDs per room, in order of progression
const FOYER_PUZZLES = ["foyer_coat_rack_key", "foyer_front_door_code"];
const LIBRARY_PUZZLES = ["library_glass_case", "library_bookcase_order"];
const STUDY_PUZZLES = [
  "study_candle_sequence",
  "study_mirror_word",
  "study_safe_combination",
];

/**
 * Returns the most relevant undisplayed hint object for the current state,
 * or null if all 3 have been used or the budget is exhausted.
 *
 * Priority order:
 * 1. hint_foyer_clues   — if any Foyer puzzle unsolved and hint not displayed
 * 2. hint_library_scroll — if any Library puzzle unsolved and hint not displayed
 * 3. hint_study_safe    — if any Study puzzle unsolved and hint not displayed
 * Falls through to the next undisplayed hint if the most-relevant is already shown.
 */
export function nextHintFor(state) {
  if (state.hintsUsed >= 3) return null;

  const solved = new Set(state.solvedPuzzles);
  const displayed = new Set(state.displayedHints);

  const foyerUnsolved = FOYER_PUZZLES.some((id) => !solved.has(id));
  const libraryUnsolved = LIBRARY_PUZZLES.some((id) => !solved.has(id));
  // study unsolved means any study puzzle not in solved set
  const studyUnsolved = STUDY_PUZZLES.some((id) => !solved.has(id));

  // If all puzzles are solved, no more hints to give
  if (!foyerUnsolved && !libraryUnsolved && !studyUnsolved) {
    return null;
  }

  // Build a priority-ordered list of hints to try
  const candidates = [];
  if (foyerUnsolved) candidates.push(HINTS[0]);
  if (libraryUnsolved) candidates.push(HINTS[1]);
  if (studyUnsolved) candidates.push(HINTS[2]);

  // Fall back to any undisplayed hint if the preferred ones are already shown
  for (const hint of candidates) {
    if (!displayed.has(hint.id)) return hint;
  }

  // All relevant hints displayed — no more to give
  return null;
}

/**
 * Returns a new state with hintsUsed incremented and the selected hint's id
 * pushed into displayedHints. If no hint is available, returns state unchanged.
 */
export function consumeHint(state) {
  const hint = nextHintFor(state);
  if (!hint) return state;

  return {
    ...state,
    hintsUsed: state.hintsUsed + 1,
    displayedHints: [...state.displayedHints, hint.id],
    lastMessage: { text: hint.text, type: "hint" },
  };
}
