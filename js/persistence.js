// js/persistence.js
// localStorage wrapper for best-time record.
// All storage access is wrapped in try/catch — failures are silent.

const KEY = "haunted-manor:bestTime";

/**
 * Returns the stored best-time record, or null if none exists or parse fails.
 * @returns {{ timeRemainingMs: number, moveCount: number, score: number, achievedAt: string }|null}
 */
export function loadBestTime() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Validate shape
    if (
      typeof parsed.score === "number" &&
      typeof parsed.timeRemainingMs === "number" &&
      typeof parsed.moveCount === "number"
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Saves the game result if the score beats the current best.
 * Swallows all exceptions (quota exceeded, private mode, etc.).
 * @param {number} timeRemainingMs
 * @param {number} moveCount
 * @param {number} gameScore
 */
export function maybeSave(timeRemainingMs, moveCount, gameScore) {
  try {
    const current = loadBestTime();
    if (current && current.score >= gameScore) return;

    const record = {
      timeRemainingMs,
      moveCount,
      score: gameScore,
      achievedAt: new Date().toISOString(),
    };
    localStorage.setItem(KEY, JSON.stringify(record));
  } catch {
    // Silent — private mode or quota exceeded
  }
}

/**
 * Clears the best-time record.
 * For dev/debug use; called from window.__MANOR_DEBUG__ if present.
 */
export function clearBestTime() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Silent
  }
}
