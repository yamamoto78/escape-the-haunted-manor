// js/engine/timer.js
// Pure countdown and scoring helpers.
// No DOM, no Date.now() calls — callers supply `now`.

/**
 * Returns time remaining in milliseconds.
 * Accounts for accumulated pause time.
 * Returns 0 (not negative) when the clock has expired.
 *
 * @param {object} state  - game state (timerStartedAt, timerDurationMs, timerPausedAt, totalPausedMs)
 * @param {number} now    - current timestamp in ms (e.g. Date.now())
 */
export function timeRemainingMs(state, now) {
  if (state.timerStartedAt === null) return state.timerDurationMs;

  // If currently paused, elapsed time stopped growing at timerPausedAt
  const effectiveNow = state.timerPausedAt !== null ? state.timerPausedAt : now;
  const elapsed = effectiveNow - state.timerStartedAt - state.totalPausedMs;
  return Math.max(0, state.timerDurationMs - elapsed);
}

/**
 * Formats milliseconds as a "MM:SS" string.
 *
 * @param {number} ms
 * @returns {string}
 */
export function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Computes the final game score.
 * score = timeRemainingSeconds * 10 − moveCount * 5, floored at 0.
 *
 * @param {object} state       - game state
 * @param {number} finishedAt  - timestamp when the player won (ms)
 * @returns {number}
 */
export function score(state, finishedAt) {
  const secsRemaining = Math.floor(timeRemainingMs(state, finishedAt) / 1000);
  return Math.max(0, secsRemaining * 10 - state.moveCount * 5);
}
