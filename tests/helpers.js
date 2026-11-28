// tests/helpers.js
// Test utilities: PRNG, action generators, state runners.

/**
 * Mulberry32 seeded PRNG.
 * @param {number} seed
 * @returns {Function} () => number in [0, 1)
 */
export function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generate a random valid action.
 * @param {object} state
 * @param {Function} prng
 * @returns {object} action
 */
export function randomAction(state, prng) {
  const actionTypes = [
    "NAVIGATE_ROOM",
    "CLICK_HOTSPOT",
    "PICK_UP_ITEM",
    "USE_ITEM",
    "SUBMIT_PUZZLE",
    "REQUEST_HINT",
    "PAUSE_TOGGLE",
  ];

  const type = actionTypes[Math.floor(prng() * actionTypes.length)];

  const now = Date.now();

  switch (type) {
    case "NAVIGATE_ROOM":
      return { type, roomId: ["foyer", "library", "study"][Math.floor(prng() * 3)] };

    case "CLICK_HOTSPOT": {
      const hotspotIds = ["foyer_portrait", "foyer_clock", "foyer_coat_rack", "foyer_front_door", "foyer_exit_library"];
      return { type, hotspotId: hotspotIds[Math.floor(prng() * hotspotIds.length)] };
    }

    case "PICK_UP_ITEM":
      return { type, itemId: ["brass_key", "riddle_scroll"][Math.floor(prng() * 2)] };

    case "USE_ITEM":
      return {
        type,
        itemId: ["brass_key", "riddle_scroll"][Math.floor(prng() * 2)],
        hotspotId: ["library_glass_case", "library_bookcase"][Math.floor(prng() * 2)],
      };

    case "SUBMIT_PUZZLE": {
      const puzzleIds = [
        "foyer_front_door_code",
        "library_bookcase_order",
        "study_candle_sequence",
        "study_mirror_word",
        "study_safe_combination",
      ];
      const puzzleId = puzzleIds[Math.floor(prng() * puzzleIds.length)];
      let answer = "";
      if (puzzleId === "foyer_front_door_code") answer = Math.random() > 0.5 ? "7483" : "1234";
      else if (puzzleId === "library_bookcase_order") answer = "B,E,A,C,D";
      else if (puzzleId === "study_candle_sequence") answer = "1,3,5,2,4";
      else if (puzzleId === "study_mirror_word") answer = Math.random() > 0.5 ? "department" : "wrong";
      else if (puzzleId === "study_safe_combination") answer = Math.random() > 0.5 ? "3917" : "1234";
      return { type, puzzleId, answer };
    }

    case "REQUEST_HINT":
      return { type };

    case "PAUSE_TOGGLE":
      return { type, now };

    default:
      return { type: "NAVIGATE_ROOM", roomId: "foyer" };
  }
}

/**
 * Run a sequence of actions through the reducer.
 * @param {object} initialState
 * @param {object} reduce - the reducer function
 * @param {Array} actions
 * @returns {object} final state
 */
export function runActions(initialState, reduce, actions) {
  let state = initialState;
  for (const action of actions) {
    state = reduce(state, action);
  }
  return state;
}

/**
 * Known-correct solution walkthrough as an action sequence.
 * Solves all 7 puzzles in order and wins the game.
 */
export function solutionWalkthrough() {
  return [
    { type: "START_GAME", now: 1000 },
    { type: "NAVIGATE_ROOM", roomId: "library" },
    { type: "NAVIGATE_ROOM", roomId: "foyer" },
    { type: "CLICK_HOTSPOT", hotspotId: "foyer_coat_rack" }, // picks up brass_key, solves foyer_coat_rack_key
    { type: "NAVIGATE_ROOM", roomId: "library" },
    { type: "CLICK_HOTSPOT", hotspotId: "library_glass_case" }, // examine only
    { type: "USE_ITEM", itemId: "brass_key", hotspotId: "library_glass_case" }, // unlocks, gets riddle_scroll, solves library_glass_case
    { type: "CLICK_HOTSPOT", hotspotId: "library_bookcase" }, // opens puzzle panel
    { type: "SELECT_BOOK", letter: "B" },
    { type: "SELECT_BOOK", letter: "E" },
    { type: "SELECT_BOOK", letter: "A" },
    { type: "SELECT_BOOK", letter: "C" },
    { type: "SELECT_BOOK", letter: "D" },
    { type: "SUBMIT_PUZZLE", puzzleId: "library_bookcase_order", answer: "B,E,A,C,D" }, // solves library_bookcase_order
    { type: "NAVIGATE_ROOM", roomId: "study" },
    { type: "SUBMIT_PUZZLE", puzzleId: "study_candle_sequence", answer: "1,3,5,2,4" }, // solves study_candle_sequence
    { type: "SUBMIT_PUZZLE", puzzleId: "study_mirror_word", answer: "department" }, // solves study_mirror_word
    { type: "SUBMIT_PUZZLE", puzzleId: "study_safe_combination", answer: "3917" }, // solves study_safe_combination
    { type: "NAVIGATE_ROOM", roomId: "library" },
    { type: "NAVIGATE_ROOM", roomId: "foyer" },
    { type: "SUBMIT_PUZZLE", puzzleId: "foyer_front_door_code", answer: "7483" }, // solves foyer_front_door_code, triggers WIN
  ];
}
