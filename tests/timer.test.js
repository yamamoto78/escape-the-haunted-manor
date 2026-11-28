// tests/timer.test.js
// Unit tests for timer and score functions.

import { test } from "node:test";
import assert from "node:assert/strict";
import { timeRemainingMs, score, formatTime } from "../js/engine/timer.js";
import { initialState } from "../js/engine/state.js";

test("timeRemainingMs: at start returns full duration", (t) => {
  const state = {
    ...initialState,
    timerStartedAt: 1000,
    timerDurationMs: 900_000,
  };
  const remaining = timeRemainingMs(state, 1000);
  assert.equal(remaining, 900_000);
});

test("timeRemainingMs: after 500s elapsed", (t) => {
  const state = {
    ...initialState,
    timerStartedAt: 1000,
    timerDurationMs: 900_000,
  };
  const remaining = timeRemainingMs(state, 1000 + 500_000);
  assert.equal(remaining, 400_000);
});

test("timeRemainingMs: expired returns 0 (not negative)", (t) => {
  const state = {
    ...initialState,
    timerStartedAt: 1000,
    timerDurationMs: 900_000,
  };
  const remaining = timeRemainingMs(state, 1000 + 1_000_000); // 100s over
  assert.equal(remaining, 0);
});

test("timeRemainingMs: null timerStartedAt returns full duration", (t) => {
  const state = {
    ...initialState,
    timerStartedAt: null,
    timerDurationMs: 900_000,
  };
  const remaining = timeRemainingMs(state, 999_999);
  assert.equal(remaining, 900_000);
});

test("timeRemainingMs: paused accounts for pause offset", (t) => {
  const state = {
    ...initialState,
    timerStartedAt: 1000,
    timerDurationMs: 900_000,
    timerPausedAt: 100_000, // paused at 99s elapsed
    totalPausedMs: 50_000, // previously paused for 50s
  };
  // Check at 150_000: elapsed = (100_000 - 1_000 - 50_000) = 49_000
  // remaining = 900_000 - 49_000 = 851_000
  const remaining = timeRemainingMs(state, 150_000);
  assert.equal(remaining, 851_000);
});

test("score: 400s remaining, 10 moves", (t) => {
  const state = {
    ...initialState,
    timerStartedAt: 1000,
    timerDurationMs: 900_000,
    moveCount: 10,
  };
  const result = score(state, 1000 + 500_000);
  // remaining = 400_000ms = 400s
  // score = 400 * 10 - 10 * 5 = 4000 - 50 = 3950
  assert.equal(result, 3950);
});

test("score: floored at 0", (t) => {
  const state = {
    ...initialState,
    timerStartedAt: 1000,
    timerDurationMs: 900_000,
    moveCount: 1000, // many moves = negative before floor
  };
  const result = score(state, 1000 + 500_000);
  // remaining = 400s
  // raw = 400 * 10 - 1000 * 5 = 4000 - 5000 = -1000
  // floored = 0
  assert.equal(result, 0);
});

test("score: example from design doc (423s, 31 moves = 4075)", (t) => {
  const state = {
    ...initialState,
    timerStartedAt: 1000,
    timerDurationMs: 900_000,
    moveCount: 31,
  };
  // 423s remaining = 423_000ms
  const result = score(state, 1000 + (900_000 - 423_000));
  // 423 * 10 - 31 * 5 = 4230 - 155 = 4075
  assert.equal(result, 4075);
});

test("formatTime: 15:00 at start", (t) => {
  assert.equal(formatTime(900_000), "15:00");
});

test("formatTime: 10:30", (t) => {
  assert.equal(formatTime(630_000), "10:30");
});

test("formatTime: 0:05 (5 seconds)", (t) => {
  assert.equal(formatTime(5000), "00:05");
});

test("formatTime: 0:00 (expired)", (t) => {
  assert.equal(formatTime(0), "00:00");
});

test("formatTime: negative clamped to 0:00", (t) => {
  assert.equal(formatTime(-10_000), "00:00");
});
