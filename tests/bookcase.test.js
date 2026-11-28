// tests/bookcase.test.js
// Regression tests for the bookcase SELECT_BOOK / RESET_BOOK fix.

import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState, reduce } from "../js/engine/state.js";
import { checkSequencePrefix } from "../js/engine/puzzles.js";
import { PUZZLE_MAP } from "../js/engine/puzzles.js";

// ---------------------------------------------------------------------------
// Helper: open the bookcase puzzle panel from a state that meets requirements
// ---------------------------------------------------------------------------
function openBookcaseState() {
  return {
    ...initialState,
    phase: "PLAYING",
    currentRoom: "library",
    inventory: ["riddle_scroll"],
    solvedPuzzles: ["foyer_coat_rack_key", "library_glass_case"],
    activePuzzleId: "library_bookcase_order",
    puzzleBuffer: [],
  };
}

// ---------------------------------------------------------------------------
// Issue 1 regression: SELECT_BOOK accumulates puzzleBuffer
// ---------------------------------------------------------------------------

test("SELECT_BOOK: first correct letter accumulates buffer without consuming a move", (t) => {
  const state = openBookcaseState();
  const next = reduce(state, { type: "SELECT_BOOK", letter: "B" });

  assert.deepEqual(next.puzzleBuffer, ["B"]);
  assert.equal(next.moveCount, 0); // no move on correct prefix
  assert.equal(next.activePuzzleId, "library_bookcase_order"); // panel stays open
});

test("SELECT_BOOK: accumulates full correct sequence B E A C D", (t) => {
  let state = openBookcaseState();

  state = reduce(state, { type: "SELECT_BOOK", letter: "B" });
  assert.deepEqual(state.puzzleBuffer, ["B"]);
  assert.equal(state.moveCount, 0);

  state = reduce(state, { type: "SELECT_BOOK", letter: "E" });
  assert.deepEqual(state.puzzleBuffer, ["B", "E"]);
  assert.equal(state.moveCount, 0);

  state = reduce(state, { type: "SELECT_BOOK", letter: "A" });
  assert.deepEqual(state.puzzleBuffer, ["B", "E", "A"]);

  state = reduce(state, { type: "SELECT_BOOK", letter: "C" });
  assert.deepEqual(state.puzzleBuffer, ["B", "E", "A", "C"]);

  state = reduce(state, { type: "SELECT_BOOK", letter: "D" });
  assert.deepEqual(state.puzzleBuffer, ["B", "E", "A", "C", "D"]);

  // Panel still open — player must still press Submit
  assert.equal(state.activePuzzleId, "library_bookcase_order");
  assert(!state.solvedPuzzles.includes("library_bookcase_order"));
  assert.equal(state.moveCount, 0);
});

test("SELECT_BOOK: wrong first letter resets buffer and increments move", (t) => {
  const state = openBookcaseState();
  const next = reduce(state, { type: "SELECT_BOOK", letter: "A" }); // should be B first

  assert.deepEqual(next.puzzleBuffer, []);
  assert.equal(next.moveCount, 1);
  assert.equal(next.lastMessage?.type, "fail");
  assert(next.lastMessage.text.includes("shudders"));
  assert.equal(next.activePuzzleId, "library_bookcase_order"); // panel stays open
});

test("SELECT_BOOK: wrong letter mid-sequence resets buffer", (t) => {
  let state = openBookcaseState();
  state = reduce(state, { type: "SELECT_BOOK", letter: "B" });
  state = reduce(state, { type: "SELECT_BOOK", letter: "E" });
  const next = reduce(state, { type: "SELECT_BOOK", letter: "D" }); // should be A

  assert.deepEqual(next.puzzleBuffer, []);
  assert.equal(next.moveCount, 1);
  assert.equal(next.lastMessage?.type, "fail");
});

// ---------------------------------------------------------------------------
// Issue 2 regression: RESET_BOOK keeps panel open, only clears buffer
// ---------------------------------------------------------------------------

test("RESET_BOOK: clears puzzleBuffer without closing the panel", (t) => {
  let state = openBookcaseState();
  state = reduce(state, { type: "SELECT_BOOK", letter: "B" });
  state = reduce(state, { type: "SELECT_BOOK", letter: "E" });
  assert.deepEqual(state.puzzleBuffer, ["B", "E"]);

  const next = reduce(state, { type: "RESET_BOOK" });

  assert.deepEqual(next.puzzleBuffer, []);
  assert.equal(next.activePuzzleId, "library_bookcase_order"); // panel still open
  assert.equal(next.moveCount, 0); // no move consumed
});

test("RESET_BOOK: does not close the panel (unlike CLOSE_PANEL)", (t) => {
  const state = openBookcaseState();
  const afterReset = reduce(state, { type: "RESET_BOOK" });
  const afterClose = reduce(state, { type: "CLOSE_PANEL" });

  assert.equal(afterReset.activePuzzleId, "library_bookcase_order");
  assert.equal(afterClose.activePuzzleId, null);
});

// ---------------------------------------------------------------------------
// Full flow: B E A C D → SUBMIT_PUZZLE succeeds → Study reachable
// ---------------------------------------------------------------------------

test("Full bookcase flow: B→E→A→C→D then Submit solves library_bookcase_order", (t) => {
  let state = openBookcaseState();

  // Select all five books in correct order
  for (const letter of ["B", "E", "A", "C", "D"]) {
    state = reduce(state, { type: "SELECT_BOOK", letter });
  }

  assert.deepEqual(state.puzzleBuffer, ["B", "E", "A", "C", "D"]);
  assert(!state.solvedPuzzles.includes("library_bookcase_order"));

  // Submit
  state = reduce(state, {
    type: "SUBMIT_PUZZLE",
    puzzleId: "library_bookcase_order",
    answer: state.puzzleBuffer.join(","),
  });

  assert(state.solvedPuzzles.includes("library_bookcase_order"));
  assert.equal(state.lastMessage?.type, "success");
  assert(state.lastMessage.text.includes("passage"));
  assert.equal(state.activePuzzleId, null); // panel closed after success
  assert.equal(state.moveCount, 1); // SUBMIT_PUZZLE on correct answer costs 1 move
});

test("Full bookcase flow: Study becomes reachable after solving", (t) => {
  let state = openBookcaseState();

  for (const letter of ["B", "E", "A", "C", "D"]) {
    state = reduce(state, { type: "SELECT_BOOK", letter });
  }
  state = reduce(state, {
    type: "SUBMIT_PUZZLE",
    puzzleId: "library_bookcase_order",
    answer: "B,E,A,C,D",
  });

  // Now navigate to study should succeed
  const next = reduce(state, { type: "NAVIGATE_ROOM", roomId: "study" });
  assert.equal(next.currentRoom, "study");
  assert.equal(next.lastMessage, null); // no failure message
});

test("SUBMIT_PUZZLE with partial buffer (< 5 letters) fails correctly", (t) => {
  let state = openBookcaseState();
  state = reduce(state, { type: "SELECT_BOOK", letter: "B" });
  state = reduce(state, { type: "SELECT_BOOK", letter: "E" });

  // Attempt to submit with only 2 letters
  const next = reduce(state, {
    type: "SUBMIT_PUZZLE",
    puzzleId: "library_bookcase_order",
    answer: "B,E",
  });

  assert(!next.solvedPuzzles.includes("library_bookcase_order"));
  assert.equal(next.lastMessage?.type, "fail");
  assert.equal(next.moveCount, 1);
});

// ---------------------------------------------------------------------------
// SELECT_BOOK is a no-op when bookcase puzzle is not active
// ---------------------------------------------------------------------------

test("SELECT_BOOK: no-op when activePuzzleId is not library_bookcase_order", (t) => {
  const state = {
    ...initialState,
    phase: "PLAYING",
    activePuzzleId: null,
    puzzleBuffer: [],
  };
  const next = reduce(state, { type: "SELECT_BOOK", letter: "B" });
  assert.equal(next, state); // unchanged
});

test("SELECT_BOOK: no-op when puzzle already solved", (t) => {
  const state = {
    ...openBookcaseState(),
    solvedPuzzles: ["foyer_coat_rack_key", "library_glass_case", "library_bookcase_order"],
  };
  const next = reduce(state, { type: "SELECT_BOOK", letter: "B" });
  assert.equal(next, state); // unchanged
});

// ---------------------------------------------------------------------------
// RESET_BOOK is a no-op outside the bookcase panel
// ---------------------------------------------------------------------------

test("RESET_BOOK: no-op when activePuzzleId is null", (t) => {
  const state = { ...initialState, phase: "PLAYING", activePuzzleId: null };
  const next = reduce(state, { type: "RESET_BOOK" });
  assert.equal(next, state);
});

// ---------------------------------------------------------------------------
// checkSequencePrefix sanity (re-verified for the bookcase puzzle)
// ---------------------------------------------------------------------------

test("checkSequencePrefix: bookcase B,E,A,C,D — prefix tests", (t) => {
  const puzzle = PUZZLE_MAP["library_bookcase_order"];

  assert.equal(checkSequencePrefix(puzzle, ["B"]), "correct_so_far");
  assert.equal(checkSequencePrefix(puzzle, ["B", "E"]), "correct_so_far");
  assert.equal(checkSequencePrefix(puzzle, ["B", "E", "A"]), "correct_so_far");
  assert.equal(checkSequencePrefix(puzzle, ["B", "E", "A", "C"]), "correct_so_far");
  assert.equal(checkSequencePrefix(puzzle, ["B", "E", "A", "C", "D"]), "complete");
  assert.equal(checkSequencePrefix(puzzle, ["A"]), "wrong");
  assert.equal(checkSequencePrefix(puzzle, ["B", "A"]), "wrong");
});
