// tests/state.test.js
// Unit tests for the state reducer.

import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState, reduce, startGame, navigateRoom, clickHotspot, pickUpItem, useItem, submitPuzzle, requestHint, timerExpired, winGame, restart } from "../js/engine/state.js";

test("START_GAME: TITLE → PLAYING with timer started", (t) => {
  const now = 1000;
  const action = { type: "START_GAME", now };
  const next = reduce(initialState, action);

  assert.equal(next.phase, "PLAYING");
  assert.equal(next.timerStartedAt, now);
  assert.equal(next.timerDurationMs, 900_000);
  assert.equal(next.inventory.length, 0);
  assert.equal(next.moveCount, 0);
});

test("NAVIGATE_ROOM: updates currentRoom and increments moveCount", (t) => {
  const state = { ...initialState, phase: "PLAYING", currentRoom: "foyer" };
  const action = { type: "NAVIGATE_ROOM", roomId: "library" };
  const next = reduce(state, action);

  assert.equal(next.currentRoom, "library");
  assert.equal(next.moveCount, 1);
});

test("NAVIGATE_ROOM: blocked to Study until bookcase puzzle solved", (t) => {
  const state = { ...initialState, phase: "PLAYING", currentRoom: "library" };
  const action = { type: "NAVIGATE_ROOM", roomId: "study" };
  const next = reduce(state, action);

  assert.equal(next.currentRoom, "library"); // unchanged
  assert.equal(next.lastMessage?.type, "fail");
  assert(next.lastMessage.text.includes("bookcase"));
});

test("NAVIGATE_ROOM: allowed to Study after bookcase solved", (t) => {
  const state = {
    ...initialState,
    phase: "PLAYING",
    currentRoom: "library",
    solvedPuzzles: ["library_bookcase_order"],
  };
  const action = { type: "NAVIGATE_ROOM", roomId: "study" };
  const next = reduce(state, action);

  assert.equal(next.currentRoom, "study");
  assert.equal(next.moveCount, 1);
});

test("PICK_UP_ITEM: adds item to inventory and increments moveCount", (t) => {
  const state = { ...initialState, phase: "PLAYING" };
  const action = { type: "PICK_UP_ITEM", itemId: "brass_key" };
  const next = reduce(state, action);

  assert(next.inventory.includes("brass_key"));
  assert.equal(next.moveCount, 1);
});

test("PICK_UP_ITEM: rejected when inventory full", (t) => {
  const state = {
    ...initialState,
    phase: "PLAYING",
    inventory: Array(8).fill("dummy"),
  };
  const action = { type: "PICK_UP_ITEM", itemId: "brass_key" };
  const next = reduce(state, action);

  assert.equal(next.inventory.length, 8); // unchanged
  assert.equal(next.lastMessage?.type, "fail");
});

test("USE_ITEM: glass case with brass_key", (t) => {
  const state = {
    ...initialState,
    phase: "PLAYING",
    currentRoom: "library",
    inventory: ["brass_key"],
  };
  const action = { type: "USE_ITEM", itemId: "brass_key", hotspotId: "library_glass_case" };
  const next = reduce(state, action);

  assert(next.inventory.includes("riddle_scroll"));
  assert(!next.inventory.includes("brass_key"));
  assert(next.usedItems.includes("brass_key"));
  assert(next.solvedPuzzles.includes("library_glass_case"));
});

test("USE_ITEM: wrong item returns no-change message", (t) => {
  const state = { ...initialState, phase: "PLAYING", inventory: ["wrong_item"] };
  const action = { type: "USE_ITEM", itemId: "wrong_item", hotspotId: "library_glass_case" };
  const next = reduce(state, action);

  // Should return state with a failure message, but inventory/puzzles unchanged
  assert.equal(next.inventory.length, 1);
  assert.equal(next.inventory[0], "wrong_item");
  assert.deepEqual(next.solvedPuzzles, []);
  assert.equal(next.lastMessage?.type, "fail");
});

test("SUBMIT_PUZZLE: correct answer", (t) => {
  const state = {
    ...initialState,
    phase: "PLAYING",
    currentRoom: "foyer",
    inventory: ["brass_key", "riddle_scroll"],
    solvedPuzzles: ["library_glass_case", "library_bookcase_order"],
  };
  const action = { type: "SUBMIT_PUZZLE", puzzleId: "foyer_front_door_code", answer: "7483" };
  const next = reduce(state, action);

  assert(next.solvedPuzzles.includes("foyer_front_door_code"));
  assert.equal(next.lastMessage?.type, "success");
});

test("SUBMIT_PUZZLE: incorrect answer increments moveCount but doesn't solve", (t) => {
  const state = { ...initialState, phase: "PLAYING", currentRoom: "foyer" };
  const action = { type: "SUBMIT_PUZZLE", puzzleId: "foyer_front_door_code", answer: "1234" };
  const next = reduce(state, action);

  assert(!next.solvedPuzzles.includes("foyer_front_door_code"));
  assert.equal(next.moveCount, 1);
  assert.equal(next.lastMessage?.type, "fail");
});

test("WIN_GAME: sets phase to WIN with score", (t) => {
  const state = {
    ...initialState,
    phase: "PLAYING",
    moveCount: 10,
    timerStartedAt: 1000,
  };
  const finishedAt = 1000 + 500_000; // 500s elapsed, 400s remain
  const action = { type: "WIN_GAME", finishedAt };
  const next = reduce(state, action);

  assert.equal(next.phase, "WIN");
  assert.equal(next.finalMoveCount, 10);
  assert.equal(next.finalScore, 400 * 10 - 10 * 5); // 3950
});

test("TIMER_EXPIRED: PLAYING → LOSE", (t) => {
  const state = { ...initialState, phase: "PLAYING" };
  const action = { type: "TIMER_EXPIRED" };
  const next = reduce(state, action);

  assert.equal(next.phase, "LOSE");
});

test("RESTART: resets to initialState", (t) => {
  const state = {
    ...initialState,
    phase: "WIN",
    moveCount: 50,
    inventory: ["brass_key"],
  };
  const next = reduce(state, { type: "RESTART" });

  assert.equal(next.phase, "TITLE");
  assert.equal(next.moveCount, 0);
  assert.equal(next.inventory.length, 0);
});

test("REQUEST_HINT: increments hintsUsed", (t) => {
  const state = { ...initialState, phase: "PLAYING", hintsUsed: 0 };
  const next = reduce(state, { type: "REQUEST_HINT" });

  assert.equal(next.hintsUsed, 1);
  assert(next.displayedHints.length > 0);
});

test("REQUEST_HINT: disabled at hintsUsed=3", (t) => {
  const state = { ...initialState, phase: "PLAYING", hintsUsed: 3 };
  const next = reduce(state, { type: "REQUEST_HINT" });

  assert.equal(next.hintsUsed, 3); // unchanged
});

test("PAUSE_TOGGLE: on then off", (t) => {
  const state = { ...initialState, phase: "PLAYING", paused: false, timerPausedAt: null };
  const now1 = 10_000;
  const next1 = reduce(state, { type: "PAUSE_TOGGLE", now: now1 });

  assert.equal(next1.paused, true);
  assert.equal(next1.timerPausedAt, now1);

  const now2 = 20_000;
  const next2 = reduce(next1, { type: "PAUSE_TOGGLE", now: now2 });

  assert.equal(next2.paused, false);
  assert.equal(next2.timerPausedAt, null);
  assert.equal(next2.totalPausedMs, 10_000); // 20_000 - 10_000
});
