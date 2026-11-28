// js/engine/state.js
// Game state reducer and action creators.
// Pure module — no DOM, no window, no localStorage.

import { PUZZLE_MAP, checkAnswer, checkSequencePrefix } from "./puzzles.js";
import { HOTSPOT_MAP, ITEM_MAP } from "./rooms.js";
import { consumeHint } from "./hints.js";
import { timeRemainingMs, score } from "./timer.js";

// ---------------------------------------------------------------------------
// Initial state
// ---------------------------------------------------------------------------

export const initialState = {
  phase: "TITLE", // "TITLE" | "PLAYING" | "WIN" | "LOSE"

  currentRoom: "foyer",
  inventory: [],     // itemId[]
  usedItems: [],     // itemId[]
  solvedPuzzles: [], // puzzleId[]
  displayedHints: [],// hintId[]

  hintsUsed: 0,
  moveCount: 0,

  timerStartedAt: null,
  timerDurationMs: 900_000, // 15 minutes
  timerPausedAt: null,
  totalPausedMs: 0,

  lastMessage: null,     // { text, type: "info"|"success"|"fail"|"hint" }
  activePuzzleId: null,  // which puzzle panel is open
  inspectedItemId: null, // which item inspect modal is open
  paused: false,

  // Final results (set on WIN_GAME)
  finalScore: null,
  finalTimeRemainingMs: null,
  finalMoveCount: null,
};

// ---------------------------------------------------------------------------
// Action creators
// ---------------------------------------------------------------------------

export const startGame = (now) => ({ type: "START_GAME", now });
export const navigateRoom = (roomId) => ({ type: "NAVIGATE_ROOM", roomId });
export const clickHotspot = (hotspotId) => ({ type: "CLICK_HOTSPOT", hotspotId });
export const pickUpItem = (itemId) => ({ type: "PICK_UP_ITEM", itemId });
export const useItem = (itemId, hotspotId) => ({ type: "USE_ITEM", itemId, hotspotId });
export const submitPuzzle = (puzzleId, answer) => ({ type: "SUBMIT_PUZZLE", puzzleId, answer });
export const advanceCandleSequence = (candleNum) => ({ type: "ADVANCE_CANDLE", candleNum });
export const selectBook = (letter) => ({ type: "SELECT_BOOK", letter });
export const resetBook = () => ({ type: "RESET_BOOK" });
export const requestHint = () => ({ type: "REQUEST_HINT" });
export const timerExpired = () => ({ type: "TIMER_EXPIRED" });
export const winGame = (finishedAt) => ({ type: "WIN_GAME", finishedAt });
export const restart = () => ({ type: "RESTART" });
export const pauseToggle = (now) => ({ type: "PAUSE_TOGGLE", now });
export const closePanel = () => ({ type: "CLOSE_PANEL" });
export const inspectItem = (itemId) => ({ type: "INSPECT_ITEM", itemId });
export const closeInspect = () => ({ type: "CLOSE_INSPECT" });

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const MAX_INVENTORY = 8;

function isSolved(state, puzzleId) {
  return state.solvedPuzzles.includes(puzzleId);
}

function isPuzzleLocked(puzzle, state) {
  if (!puzzle.lockedUntil) return false;
  const guards = Array.isArray(puzzle.lockedUntil)
    ? puzzle.lockedUntil
    : [puzzle.lockedUntil];
  return guards.some((id) => !isSolved(state, id));
}

function withMessage(state, text, type = "info") {
  return { ...state, lastMessage: { text, type } };
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

export function reduce(state, action) {
  switch (action.type) {

    // -----------------------------------------------------------------------
    case "START_GAME": {
      const now = action.now ?? Date.now();
      return {
        ...initialState,
        phase: "PLAYING",
        timerStartedAt: now,
        lastMessage: null,
      };
    }

    // -----------------------------------------------------------------------
    case "NAVIGATE_ROOM": {
      if (state.phase !== "PLAYING") return state;
      const { roomId } = action;

      // Check if the study exit is locked
      if (roomId === "study" && !isSolved(state, "library_bookcase_order")) {
        return withMessage(
          state,
          "A heavy bookcase blocks the passage — perhaps the books must be arranged correctly.",
          "fail"
        );
      }

      return {
        ...state,
        currentRoom: roomId,
        moveCount: state.moveCount + 1,
        activePuzzleId: null,
        lastMessage: null,
      };
    }

    // -----------------------------------------------------------------------
    case "CLICK_HOTSPOT": {
      if (state.phase !== "PLAYING") return state;
      const { hotspotId } = action;
      const hotspot = HOTSPOT_MAP[hotspotId];
      if (!hotspot) return state;

      const interaction = hotspot.interaction;

      // navigate handled separately via NAVIGATE_ROOM
      if (interaction.type === "navigate") {
        return reduce(state, navigateRoom(interaction.roomId));
      }

      // examine
      if (interaction.type === "examine") {
        // Check lockedUntil for the writing desk
        if (interaction.lockedUntil) {
          const guards = Array.isArray(interaction.lockedUntil)
            ? interaction.lockedUntil
            : [interaction.lockedUntil];
          if (guards.some((id) => !isSolved(state, id))) {
            return withMessage(
              state,
              "Nothing of interest here yet.",
              "info"
            );
          }
        }
        return {
          ...withMessage(state, hotspot.description, "info"),
          moveCount: state.moveCount + 1,
        };
      }

      // pick_up
      if (interaction.type === "pick_up") {
        const { itemProduced, puzzleId } = interaction;
        // If already picked up / puzzle solved, show already-found message
        if (puzzleId && isSolved(state, puzzleId)) {
          return withMessage(state, "You have already taken what was here.", "info");
        }
        // Also check if item is already in inventory or used items
        if (itemProduced && (state.inventory.includes(itemProduced) || state.usedItems.includes(itemProduced))) {
          return withMessage(state, "You have already taken what was here.", "info");
        }
        if (state.inventory.length >= MAX_INVENTORY) {
          return withMessage(state, "Your pockets are full.", "fail");
        }
        return {
          ...state,
          inventory: [...state.inventory, itemProduced],
          solvedPuzzles: puzzleId
            ? [...state.solvedPuzzles, puzzleId]
            : state.solvedPuzzles,
          moveCount: state.moveCount + 1,
          lastMessage: { text: hotspot.description, type: "success" },
        };
      }

      // use_item — requires a selected item in hand; handled via USE_ITEM
      if (interaction.type === "use_item") {
        // If already solved, show done message
        if (isSolved(state, interaction.puzzleId)) {
          return withMessage(
            state,
            "The key turns with a satisfying click. Inside, a rolled parchment waits.",
            "info"
          );
        }
        return withMessage(
          state,
          "The case is locked. Perhaps something in your inventory will help.",
          "info"
        );
      }

      // puzzle
      if (interaction.type === "puzzle") {
        const puzzleId = interaction.puzzleId;
        if (isSolved(state, puzzleId)) {
          return withMessage(
            state,
            "You have already solved this puzzle.",
            "info"
          );
        }
        // Check lockedUntil guards
        const puzzle = PUZZLE_MAP[puzzleId];
        if (puzzle && isPuzzleLocked(puzzle, state)) {
          return withMessage(
            state,
            "You feel unready — there is more to discover.",
            "info"
          );
        }
        // Check item requirement for bookcase
        if (puzzleId === "library_bookcase_order" && !state.inventory.includes("riddle_scroll")) {
          return withMessage(
            state,
            "The books are disordered, but you have no clue how to arrange them.",
            "info"
          );
        }
        return {
          ...state,
          activePuzzleId: puzzleId,
          puzzleBuffer: [],
          lastMessage: null,
        };
      }

      return state;
    }

    // -----------------------------------------------------------------------
    case "PICK_UP_ITEM": {
      if (state.phase !== "PLAYING") return state;
      const { itemId } = action;
      if (state.inventory.includes(itemId) || state.usedItems.includes(itemId)) {
        return withMessage(state, "You have already taken that.", "info");
      }
      if (state.inventory.length >= MAX_INVENTORY) {
        return withMessage(state, "Your pockets are full.", "fail");
      }
      return {
        ...state,
        inventory: [...state.inventory, itemId],
        moveCount: state.moveCount + 1,
        lastMessage: { text: `You pick up the ${ITEM_MAP[itemId]?.name ?? itemId}.`, type: "success" },
      };
    }

    // -----------------------------------------------------------------------
    case "USE_ITEM": {
      if (state.phase !== "PLAYING") return state;
      const { itemId, hotspotId } = action;

      if (!state.inventory.includes(itemId)) {
        return withMessage(state, "You don\u2019t have that item.", "fail");
      }

      const hotspot = HOTSPOT_MAP[hotspotId];
      if (!hotspot) return withMessage(state, "That doesn\u2019t seem to work here.", "fail");

      const interaction = hotspot.interaction;

      if (interaction.type !== "use_item") {
        return withMessage(state, "That doesn\u2019t seem to work here.", "fail");
      }

      if (interaction.itemRequired && interaction.itemRequired !== itemId) {
        return withMessage(state, "That doesn\u2019t seem to work here.", "fail");
      }

      // Already solved
      if (interaction.puzzleId && isSolved(state, interaction.puzzleId)) {
        return withMessage(state, "You have already done this.", "info");
      }

      // Success: consume item, produce new item, mark puzzle solved
      const consumed = interaction.itemConsumed ?? interaction.itemRequired;
      const newInventory = state.inventory.filter((id) => id !== consumed);
      const newUsedItems = consumed ? [...state.usedItems, consumed] : state.usedItems;
      const producedItem = interaction.itemProduced;
      
      // Don't add item if already in inventory or used
      let finalInventory = newInventory;
      if (producedItem && !newInventory.includes(producedItem) && !newUsedItems.includes(producedItem)) {
        if (newInventory.length < MAX_INVENTORY) {
          finalInventory = [...newInventory, producedItem];
        } else {
          return withMessage(state, "Your pockets are full.", "fail");
        }
      }

      return {
        ...state,
        inventory: finalInventory,
        usedItems: newUsedItems,
        solvedPuzzles: interaction.puzzleId
          ? [...state.solvedPuzzles, interaction.puzzleId]
          : state.solvedPuzzles,
        moveCount: state.moveCount + 1,
        lastMessage: {
          text: "The key turns with a satisfying click. Inside, a rolled parchment waits.",
          type: "success",
        },
      };
    }

    // -----------------------------------------------------------------------
    case "SUBMIT_PUZZLE": {
      if (state.phase !== "PLAYING") return state;
      const { puzzleId, answer } = action;
      const puzzle = PUZZLE_MAP[puzzleId];
      if (!puzzle) return state;

      if (isSolved(state, puzzleId)) {
        return withMessage(state, "You have already solved this.", "info");
      }

      const correct = checkAnswer(puzzle, answer);

      if (!correct) {
        const failMessages = {
          foyer_front_door_code: "The lock rattles but holds firm.",
          library_bookcase_order: "The bookcase shudders but does not move.",
          study_candle_sequence: "A cold draught snuffs all the candles. Try again.",
          study_mirror_word: "Your reflection smirks. That is not the answer.",
          study_safe_combination: "The dial clicks but nothing opens.",
        };
        return {
          ...withMessage(
            state,
            failMessages[puzzleId] ?? "That is not correct.",
            "fail"
          ),
          moveCount: state.moveCount + 1,
        };
      }

      // Correct answer
      const successMessages = {
        foyer_front_door_code: "The lock clicks open! The door swings wide!",
        library_bookcase_order:
          "The bookcase shudders and swings aside, revealing a dark passage to the Study.",
        study_candle_sequence:
          "All five flames ignite in sequence. A hidden compartment clicks open beneath the third stand.",
        study_mirror_word:
          "The mirror gleams. The number 39 appears etched on the frame.",
        study_safe_combination: "The safe swings open with a heavy clang.",
      };

      let newState = {
        ...state,
        solvedPuzzles: [...state.solvedPuzzles, puzzleId],
        moveCount: state.moveCount + 1,
        activePuzzleId: null,
        puzzleBuffer: [],
        lastMessage: {
          text: successMessages[puzzleId] ?? "Correct!",
          type: "success",
        },
      };

      // Puzzle-specific side effects
      if (puzzleId === "foyer_front_door_code") {
        // Trigger win via WIN_GAME — handled by main.js after state update
        // We flag it in state so main.js can dispatch winGame
        newState = { ...newState, _pendingWin: true };
      }

      return newState;
    }

    // -----------------------------------------------------------------------
    // Candle sequence: each click advances or resets the puzzle buffer
    case "ADVANCE_CANDLE": {
      if (state.phase !== "PLAYING") return state;
      const { candleNum } = action;

      // Only active when candle puzzle is open
      if (state.activePuzzleId !== "study_candle_sequence") return state;
      if (isSolved(state, "study_candle_sequence")) return state;

      const puzzle = PUZZLE_MAP["study_candle_sequence"];
      const newBuffer = [...(state.puzzleBuffer ?? []), String(candleNum)];
      const result = checkSequencePrefix(puzzle, newBuffer);

      if (result === "wrong") {
        return {
          ...withMessage(state, "A cold draught snuffs all the candles. Try again.", "fail"),
          puzzleBuffer: [],
          moveCount: state.moveCount + 1,
        };
      }

      if (result === "complete") {
        return {
          ...state,
          solvedPuzzles: [...state.solvedPuzzles, "study_candle_sequence"],
          moveCount: state.moveCount + 1,
          activePuzzleId: null,
          puzzleBuffer: [],
          lastMessage: {
            text: "All five flames ignite in sequence. A hidden compartment clicks open beneath the third stand.",
            type: "success",
          },
        };
      }

      // correct_so_far
      return {
        ...state,
        puzzleBuffer: newBuffer,
      };
    }

    // -----------------------------------------------------------------------
    // Book sequence: each click appends a letter to puzzleBuffer.
    // Uses checkSequencePrefix — wrong prefix resets; complete sequence
    // solves the puzzle (but still requires explicit SUBMIT_PUZZLE to confirm).
    case "SELECT_BOOK": {
      if (state.phase !== "PLAYING") return state;
      const { letter } = action;

      // Only active when bookcase puzzle is open
      if (state.activePuzzleId !== "library_bookcase_order") return state;
      if (isSolved(state, "library_bookcase_order")) return state;

      const puzzle = PUZZLE_MAP["library_bookcase_order"];
      const newBuffer = [...(state.puzzleBuffer ?? []), letter];
      const result = checkSequencePrefix(puzzle, newBuffer);

      if (result === "wrong") {
        return {
          ...withMessage(state, "The bookcase shudders but does not move.", "fail"),
          puzzleBuffer: [],
          moveCount: state.moveCount + 1,
        };
      }

      // correct_so_far or complete — update buffer without adding a move
      return {
        ...state,
        puzzleBuffer: newBuffer,
        lastMessage: null,
      };
    }

    // -----------------------------------------------------------------------
    // Reset the book selection buffer without closing the panel.
    case "RESET_BOOK": {
      if (state.phase !== "PLAYING") return state;
      if (state.activePuzzleId !== "library_bookcase_order") return state;
      return {
        ...state,
        puzzleBuffer: [],
        lastMessage: null,
      };
    }

    // -----------------------------------------------------------------------
    case "REQUEST_HINT": {
      if (state.phase !== "PLAYING") return state;
      if (state.hintsUsed >= 3) return state;
      return consumeHint(state);
    }

    // -----------------------------------------------------------------------
    case "TIMER_EXPIRED": {
      if (state.phase !== "PLAYING") return state;
      return {
        ...state,
        phase: "LOSE",
        activePuzzleId: null,
        inspectedItemId: null,
        lastMessage: {
          text: "The clock strikes midnight. The manor claims another soul.",
          type: "fail",
        },
      };
    }

    // -----------------------------------------------------------------------
    case "WIN_GAME": {
      if (state.phase !== "PLAYING") return state;
      const finishedAt = action.finishedAt ?? Date.now();
      const finalMs = timeRemainingMs(state, finishedAt);
      const finalScore = score(state, finishedAt);
      return {
        ...state,
        phase: "WIN",
        activePuzzleId: null,
        inspectedItemId: null,
        finalScore,
        finalTimeRemainingMs: finalMs,
        finalMoveCount: state.moveCount,
        lastMessage: {
          text: "You escape into the night! The manor shrinks behind you.",
          type: "success",
        },
      };
    }

    // -----------------------------------------------------------------------
    case "RESTART": {
      return { ...initialState };
    }

    // -----------------------------------------------------------------------
    case "PAUSE_TOGGLE": {
      if (state.phase !== "PLAYING") return state;
      const now = action.now ?? Date.now();

      if (!state.paused) {
        // Pause
        return { ...state, paused: true, timerPausedAt: now };
      } else {
        // Resume — accumulate paused duration
        const pausedDuration = now - (state.timerPausedAt ?? now);
        return {
          ...state,
          paused: false,
          timerPausedAt: null,
          totalPausedMs: state.totalPausedMs + pausedDuration,
        };
      }
    }

    // -----------------------------------------------------------------------
    case "CLOSE_PANEL": {
      return { ...state, activePuzzleId: null, puzzleBuffer: [] };
    }

    // -----------------------------------------------------------------------
    case "INSPECT_ITEM": {
      return { ...state, inspectedItemId: action.itemId };
    }

    // -----------------------------------------------------------------------
    case "CLOSE_INSPECT": {
      return { ...state, inspectedItemId: null };
    }

    // -----------------------------------------------------------------------
    default:
      return state;
  }
}
