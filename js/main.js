// js/main.js
// Entry point: boots the engine, mounts UI, runs the timer loop.

import { initialState, reduce } from "./engine/state.js";
import { timeRemainingMs, formatTime } from "./engine/timer.js";
import { play, stopWarningDrone } from "./engine/audio.js";
import { maybeSave } from "./persistence.js";
import { init as initRenderer, render, renderItemInspect } from "./ui/renderer.js";
import { mount as mountInput } from "./ui/input.js";
import { closeModal } from "./ui/modals.js";

// ---------------------------------------------------------------------------
// Global state
// ---------------------------------------------------------------------------

let currentState = { ...initialState };

// ---------------------------------------------------------------------------
// Dispatch
// ---------------------------------------------------------------------------

export function dispatch(action) {
  const prevState = currentState;
  const nextState = reduce(currentState, action);
  currentState = nextState;

  // Post-action side effects
  handleSideEffects(prevState, nextState, action);

  // Re-render
  render(currentState);

  // Handle inspect item modal separately (not part of main render tree)
  if (nextState.inspectedItemId && nextState.inspectedItemId !== prevState.inspectedItemId) {
    renderItemInspect(nextState.inspectedItemId, dispatch);
  }
  if (!nextState.inspectedItemId && prevState.inspectedItemId) {
    closeModal();
  }
}

// ---------------------------------------------------------------------------
// Side effects (audio, persistence, win trigger)
// ---------------------------------------------------------------------------

function handleSideEffects(prev, next, action) {
  // Audio cues
  if (action.type === "NAVIGATE_ROOM") play("creak");
  if (action.type === "CLICK_HOTSPOT") play("click");
  if (action.type === "USE_ITEM" && next.lastMessage?.type === "success") play("success");
  if (action.type === "ADVANCE_CANDLE") {
    if (next.lastMessage?.type === "fail") play("fail");
    else if (next.solvedPuzzles.includes("study_candle_sequence") &&
             !prev.solvedPuzzles.includes("study_candle_sequence")) play("success");
  }

  if (action.type === "SUBMIT_PUZZLE") {
    if (next.lastMessage?.type === "success") play("success");
    else if (next.lastMessage?.type === "fail") play("fail");
  }

  if (action.type === "START_GAME") play("creak");

  // Warning drone on critical timer
  if (prev.phase === "PLAYING" && next.phase === "PLAYING") {
    const remaining = timeRemainingMs(next, Date.now());
    if (remaining <= 30_000 && remaining > 0) {
      play("warning");
    }
  }

  // Stop warning drone on win/lose
  if (next.phase === "WIN" || next.phase === "LOSE") {
    stopWarningDrone();
  }

  // Win trigger
  if (next._pendingWin && next.phase === "PLAYING") {
    // Dispatch WIN_GAME after a brief delay (let success sound play first)
    const finishedAt = Date.now();
    setTimeout(() => {
      currentState = reduce(currentState, { type: "WIN_GAME", finishedAt });
      play("win");
      maybeSave(
        currentState.finalTimeRemainingMs,
        currentState.finalMoveCount,
        currentState.finalScore
      );
      render(currentState);
    }, 600);
    return;
  }

  // Persistence on WIN
  if (next.phase === "WIN" && prev.phase !== "WIN") {
    play("win");
    maybeSave(
      next.finalTimeRemainingMs,
      next.finalMoveCount,
      next.finalScore
    );
  }
}

// ---------------------------------------------------------------------------
// Timer loop
// ---------------------------------------------------------------------------

let _timerInterval = null;
let _lastTickMinute = -1;

function startTimerLoop() {
  if (_timerInterval) clearInterval(_timerInterval);
  _timerInterval = setInterval(() => {
    if (currentState.phase !== "PLAYING") return;
    if (currentState.paused) return;

    const now = Date.now();
    const remaining = timeRemainingMs(currentState, now);

    // Update the timer display (re-render HUD portion is handled inside render)
    // Fire timer tick sound once per minute
    const minutesLeft = Math.floor(remaining / 60_000);
    if (minutesLeft !== _lastTickMinute) {
      _lastTickMinute = minutesLeft;
      play("tick");
    }

    if (remaining <= 0) {
      dispatch({ type: "TIMER_EXPIRED" });
      clearInterval(_timerInterval);
      _timerInterval = null;
      return;
    }

    // Partial re-render of just the timer
    renderTimerOnly(currentState, now);
  }, 1000);
}

function renderTimerOnly(state, now) {
  // Lightweight: update only the timer element to avoid full re-render overhead
  const timerEl = document.querySelector(".timer");
  if (!timerEl) return;
  const ms = timeRemainingMs(state, now);
  const timeStr = formatTime(ms);
  timerEl.textContent = timeStr;
  timerEl.classList.toggle("timer--warning", ms <= 120_000 && ms > 30_000);
  timerEl.classList.toggle("timer--critical", ms <= 30_000);

  // Keep aria-label within ~5 s of visible time (throttled to every 5 s,
  // except the final 10 s where every second is announced assertively).
  const lastAria = Number(timerEl.dataset.ariaTs ?? 0);
  const ARIA_TICK_MS = 5_000;
  if (now - lastAria > ARIA_TICK_MS || ms <= 10_000) {
    timerEl.setAttribute("aria-label", `Time remaining: ${timeStr}`);
    timerEl.dataset.ariaTs = String(now);
  }
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

function boot() {
  initRenderer(dispatch);
  mountInput(dispatch);
  render(currentState); // render TITLE screen

}

// Start timer loop immediately; it no-ops when phase !== PLAYING
startTimerLoop();

// Expose debug hook
if (typeof window !== "undefined") {
  window.__MANOR_DEBUG__ = {
    getState: () => currentState,
    dispatch,
  };
}

// Boot on DOMContentLoaded
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
