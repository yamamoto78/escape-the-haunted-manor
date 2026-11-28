// tests/props/reachability.test.js
// Property-based tests: every puzzle is reachable and solvable, game never crashes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState, reduce } from "../../js/engine/state.js";
import { mulberry32, randomAction, solutionWalkthrough } from "../helpers.js";

test("PROP: solution walkthrough reaches WIN", (t) => {
  let state = initialState;
  const actions = solutionWalkthrough();

  for (const action of actions) {
    state = reduce(state, action);

    // After front door code is submitted correctly, it sets _pendingWin
    // We need to manually dispatch WIN_GAME
    if (state._pendingWin && state.phase === "PLAYING") {
      state = reduce(state, { type: "WIN_GAME", finishedAt: 2000 });
    }
  }

  assert.equal(state.phase, "WIN");
  assert.equal(state.solvedPuzzles.length, 7);
  assert(state.solvedPuzzles.includes("foyer_coat_rack_key"));
  assert(state.solvedPuzzles.includes("foyer_front_door_code"));
  assert(state.solvedPuzzles.includes("library_glass_case"));
  assert(state.solvedPuzzles.includes("library_bookcase_order"));
  assert(state.solvedPuzzles.includes("study_candle_sequence"));
  assert(state.solvedPuzzles.includes("study_mirror_word"));
  assert(state.solvedPuzzles.includes("study_safe_combination"));
});

test("PROP: 500 random actions never crash reducer", (t) => {
  const prng = mulberry32(0xDEADBEEF);
  let state = { ...initialState, phase: "PLAYING", timerStartedAt: 1000 };

  let actionCount = 0;
  for (let i = 0; i < 500; i++) {
    const action = randomAction(state, prng);
    try {
      state = reduce(state, action);
      actionCount++;
    } catch (e) {
      assert.fail(`Reducer crashed on action ${i}: ${action.type} - ${e.message}`);
    }
  }

  assert.equal(actionCount, 500);
});
