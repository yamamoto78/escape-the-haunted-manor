// tests/hints.test.js
// Unit tests for hint system.

import { test } from "node:test";
import assert from "node:assert/strict";
import { HINTS, nextHintFor, consumeHint } from "../js/engine/hints.js";
import { initialState } from "../js/engine/state.js";

test("nextHintFor: initial state returns foyer hint", (t) => {
  const hint = nextHintFor(initialState);
  assert.equal(hint.id, "hint_foyer_clues");
});

test("nextHintFor: foyer puzzles solved → library hint", (t) => {
  const state = {
    ...initialState,
    solvedPuzzles: ["foyer_coat_rack_key", "foyer_front_door_code"],
  };
  const hint = nextHintFor(state);
  assert.equal(hint.id, "hint_library_scroll");
});

test("nextHintFor: foyer + library puzzles solved → study hint", (t) => {
  const state = {
    ...initialState,
    solvedPuzzles: [
      "foyer_coat_rack_key",
      "foyer_front_door_code",
      "library_glass_case",
      "library_bookcase_order",
    ],
  };
  const hint = nextHintFor(state);
  assert.equal(hint.id, "hint_study_safe");
});

test("nextHintFor: all puzzles solved → returns null", (t) => {
  const state = {
    ...initialState,
    solvedPuzzles: [
      "foyer_coat_rack_key",
      "foyer_front_door_code",
      "library_glass_case",
      "library_bookcase_order",
      "study_candle_sequence",
      "study_mirror_word",
      "study_safe_combination",
    ],
  };
  const hint = nextHintFor(state);
  assert.equal(hint, null);
});

test("nextHintFor: hintsUsed=3 → returns null", (t) => {
  const state = { ...initialState, hintsUsed: 3 };
  const hint = nextHintFor(state);
  assert.equal(hint, null);
});

test("nextHintFor: hint already displayed → returns next undisplayed", (t) => {
  const state = {
    ...initialState,
    displayedHints: ["hint_foyer_clues"],
  };
  const hint = nextHintFor(state);
  assert.equal(hint.id, "hint_library_scroll");
});

test("consumeHint: increments hintsUsed and adds to displayedHints", (t) => {
  const state = initialState;
  const next = consumeHint(state);

  assert.equal(next.hintsUsed, 1);
  assert(next.displayedHints.includes("hint_foyer_clues"));
  assert.equal(next.lastMessage?.type, "hint");
});

test("consumeHint: at hintsUsed=3 returns unchanged", (t) => {
  const state = { ...initialState, hintsUsed: 3 };
  const next = consumeHint(state);

  assert.equal(next, state);
});

test("consumeHint: progressive consumption", (t) => {
  let state = initialState;

  state = consumeHint(state);
  assert.equal(state.hintsUsed, 1);
  assert.equal(state.displayedHints[0], "hint_foyer_clues");

  state = consumeHint(state);
  assert.equal(state.hintsUsed, 2);
  assert.equal(state.displayedHints.length, 2);

  state = consumeHint(state);
  assert.equal(state.hintsUsed, 3);
  assert.equal(state.displayedHints.length, 3);

  state = consumeHint(state);
  assert.equal(state.hintsUsed, 3); // stuck at 3
});
