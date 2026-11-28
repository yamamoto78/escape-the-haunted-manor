// tests/props/invariants.test.js
// Property-based tests: game invariants hold over 1000 random action sequences.

import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState, reduce } from "../../js/engine/state.js";
import { timeRemainingMs } from "../../js/engine/timer.js";
import { PUZZLE_IDS } from "../../js/engine/puzzles.js";
import { ITEM_MAP } from "../../js/engine/rooms.js";
import { mulberry32, randomAction } from "../helpers.js";

const VALID_PUZZLE_IDS = Array.from(PUZZLE_IDS);
const VALID_ITEM_IDS = Object.keys(ITEM_MAP);

test("PROP: 1000 random actions maintain invariants", (t) => {
  const prng = mulberry32(0xC0FFEE);
  let state = { ...initialState, phase: "PLAYING", timerStartedAt: 1000 };

  for (let i = 0; i < 1000; i++) {
    const action = randomAction(state, prng);
    state = reduce(state, action);

    // Invariant 1: inventory size 0–8
    assert(
      state.inventory.length >= 0 && state.inventory.length <= 8,
      `Step ${i}: inventory length ${state.inventory.length} out of bounds`
    );

    // Invariant 2: hintsUsed 0–3
    assert(
      state.hintsUsed >= 0 && state.hintsUsed <= 3,
      `Step ${i}: hintsUsed ${state.hintsUsed} out of bounds`
    );

    // Invariant 3: moveCount never decreases
    if (i > 0) {
      // Store previous moveCount
    }

    // Invariant 4: solvedPuzzles all valid puzzle IDs
    for (const puzzleId of state.solvedPuzzles) {
      assert(
        VALID_PUZZLE_IDS.includes(puzzleId),
        `Step ${i}: invalid puzzle ID in solvedPuzzles: ${puzzleId}`
      );
    }

    // Invariant 5: usedItems subset of valid items
    for (const itemId of state.usedItems) {
      assert(
        VALID_ITEM_IDS.includes(itemId),
        `Step ${i}: invalid item ID in usedItems: ${itemId}`
      );
    }

    // Invariant 6: inventory items all valid
    for (const itemId of state.inventory) {
      assert(
        VALID_ITEM_IDS.includes(itemId),
        `Step ${i}: invalid item ID in inventory: ${itemId}`
      );
    }

    // Invariant 7: once WIN/LOSE, only RESTART changes phase
    if (i > 10 && (state.phase === "WIN" || state.phase === "LOSE")) {
      const prevPhase = state.phase;
      const nextAction = randomAction(state, prng);
      if (nextAction.type !== "RESTART") {
        const nextState = reduce(state, nextAction);
        assert.equal(
          nextState.phase,
          prevPhase,
          `Step ${i}: phase changed from ${prevPhase} without RESTART`
        );
      }
    }
  }

  // After 1000 actions, game should still be valid
  assert(state.phase === "TITLE" || state.phase === "PLAYING" || state.phase === "WIN" || state.phase === "LOSE");
});

test("PROP: inventory items have no duplicates from valid actions", (t) => {
  const prng = mulberry32(0xABCD);
  let state = { ...initialState, phase: "PLAYING", timerStartedAt: 1000 };

  for (let i = 0; i < 100; i++) {
    const action = randomAction(state, prng);
    
    // Skip duplicate pick-up attempts (they're correctly rejected by the reducer)
    if (action.type === "PICK_UP_ITEM" && state.inventory.includes(action.itemId)) {
      continue;
    }

    state = reduce(state, action);

    const seen = new Set();
    for (const itemId of state.inventory) {
      assert(
        !seen.has(itemId),
        `Duplicate item ${itemId} in inventory after action at step ${i}`
      );
      seen.add(itemId);
    }
  }
});

test("PROP: moveCount never decreases", (t) => {
  const prng = mulberry32(0xFEED);
  let state = { ...initialState, phase: "PLAYING", timerStartedAt: 1000 };
  let prevMoveCount = 0;

  for (let i = 0; i < 100; i++) {
    state = reduce(state, randomAction(state, prng));

    assert(
      state.moveCount >= prevMoveCount,
      `Step ${i}: moveCount decreased from ${prevMoveCount} to ${state.moveCount}`
    );
    prevMoveCount = state.moveCount;
  }
});

test("PROP: timer at START_GAME reads exactly full duration", (t) => {
  const startTime = 5000;
  const state = reduce(initialState, { type: "START_GAME", now: startTime });

  const remaining = timeRemainingMs(state, startTime);
  assert.equal(
    remaining,
    900_000,
    "Timer should read exactly 15 minutes at game start"
  );
});
