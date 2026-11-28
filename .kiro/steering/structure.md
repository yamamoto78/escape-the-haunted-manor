# Structure Steering — Escape the Haunted Manor

## Repo Layout

```
kiroween/
├── index.html                   # single-page shell; loads CSS and JS modules
├── css/
│   ├── game.css                 # layout, HUD, inventory bar, panels, modals
│   ├── rooms.css                # per-room scene art, hotspot positions, CSS decorations
│   └── a11y.css                 # focus rings, skip links, reduced-motion overrides
├── js/
│   ├── main.js                  # entry point: boots engine, mounts UI
│   ├── engine/
│   │   ├── state.js             # reducer + action creators (pure, no DOM)
│   │   ├── puzzles.js           # puzzle definitions, check functions (pure)
│   │   ├── rooms.js             # room/hotspot/item definitions (pure data)
│   │   ├── hints.js             # hint bank, next-step resolution (pure)
│   │   ├── timer.js             # countdown logic, tick calculation (pure)
│   │   └── audio.js             # WebAudio procedural sound (may touch AudioContext)
│   ├── ui/
│   │   ├── renderer.js          # reads state, writes DOM (no state mutation)
│   │   ├── input.js             # keyboard nav, pointer events, focus trap
│   │   └── modals.js            # win/lose/inspect overlay lifecycle
│   └── persistence.js           # localStorage read/write for best-time record
├── tests/
│   ├── helpers.js               # shared: mulberry32 PRNG, action generators
│   ├── state.test.js            # reducer unit tests
│   ├── puzzles.test.js          # puzzle check-function unit tests
│   ├── hints.test.js            # hint resolution unit tests
│   ├── timer.test.js            # timer edge-case unit tests
│   └── props/
│       ├── reachability.test.js # every puzzle reachable from initial state
│       └── invariants.test.js   # inventory count, hint budget, timer bounds
├── .kiro/
│   ├── steering/
│   │   ├── product.md
│   │   ├── tech.md
│   │   └── structure.md         # this file
│   └── specs/
│       └── haunted-manor/
│           ├── requirements.md
│           ├── design.md
│           └── tasks.md
├── README.md                    # setup, run instructions, manual test checklist
└── LICENSE                      # MIT
```

## Architectural Boundary

The single most important structural rule: **`js/engine/` modules must never import from `js/ui/` or reference `document`, `window`, or `localStorage`.**

This boundary means the entire game logic — room transitions, puzzle solving, inventory management, hint dispensing, timer expiry — can be exercised by `node --test` with zero DOM setup. The UI layer is a thin adapter that calls engine functions and re-renders based on the returned state.

```
            dispatch(action)
  UI  ─────────────────────────►  Engine (state.js, puzzles.js, …)
  │   ◄─────────────────────────      │
  │       returns new state            │ pure functions only
  │                                    │ no DOM, no I/O
  └── renderer.js reads state, ────────┘
      writes DOM, plays audio
```

## Game State Machine

The top-level machine has five states:

```
TITLE ──► PLAYING ──► WIN
              │
              └──► LOSE
              │
              └──► PAUSED  (optional: Esc to pause, mobile tap-out)
```

`PLAYING` is the only state with sub-state. It tracks:

```js
{
  phase: "PLAYING",
  currentRoom: "foyer" | "library" | "study",
  inventory: Set<itemId>,          // items the player carries
  usedItems: Set<itemId>,          // items spent/consumed
  solvedPuzzles: Set<puzzleId>,    // completed puzzle IDs
  hintsUsed: 0–3,                  // global hint counter
  moveCount: number,               // incremented on every action
  timerStartedAt: DOMHighResTimeStamp,  // set once on game start
  timerDurationMs: 900_000,        // 15 × 60 × 1000
}
```

Derived values (not stored; computed by pure helpers):
- `timeRemainingMs(state, now)` — `timerStartedAt + timerDurationMs - now`
- `score(state, finishedAt)` — `timeRemainingMs × 10 − moveCount × 5` (minimum 0)

## Reducer / Action Pattern

`state.js` exports a single `reduce(state, action)` function and a set of action creator helpers. The reducer is a plain `switch` on `action.type`. Every case returns a new state object (no mutation).

Defined action types:
- `NAVIGATE_ROOM` — move to an adjacent room (always allowed in PLAYING)
- `CLICK_HOTSPOT` — examine or trigger an in-world element
- `PICK_UP_ITEM` — add item to inventory
- `USE_ITEM` — apply carried item to a hotspot
- `SUBMIT_PUZZLE` — submit an answer (digit code, ordered sequence, etc.)
- `REQUEST_HINT` — consume one of 3 hints
- `TIMER_EXPIRED` — transition to LOSE
- `WIN_GAME` — transition to WIN (triggered when final puzzle solved)
- `RESTART` — reset to TITLE state
- `RESUME` — PAUSED → PLAYING (re-bases timer offset)

## Room / Hotspot / Item Model

Defined in `js/engine/rooms.js` as plain object literals:

```js
// Room
{
  id: "foyer",
  name: "The Foyer",
  description: "…",           // flavour paragraph shown in the text panel
  exits: ["library"],         // room IDs the player can navigate to
  hotspots: [hotspot, …],
  ambientTrack: "creak",      // key into audio.js sound table
}

// Hotspot
{
  id: "foyer_portrait",
  label: "Dusty Portrait",    // aria-label and tooltip
  cssClass: "hotspot-portrait",
  interaction: {
    type: "examine" | "pick_up" | "use_item" | "puzzle",
    puzzleId?: "foyer_portrait_code",   // if type === "puzzle"
    itemRequired?: "brass_key",         // USE_ITEM guard
    itemProduced?: "folded_note",       // granted on successful interaction
    lockedUntil?: "puzzle_id",          // hidden until another puzzle solved
  },
  description: "…",           // text shown when player examines this hotspot
}

// Item
{
  id: "brass_key",
  name: "Brass Key",
  description: "An old tarnished key. The bow is shaped like a crescent moon.",
  cssClass: "item-brass-key",
  usableOn: ["library_locked_case"],
}
```

## Puzzle Model (defined in `js/engine/puzzles.js`)

```js
{
  id: "foyer_portrait_code",
  roomId: "foyer",
  type: "digit_code" | "sequence" | "word",
  prompt: "…",               // shown in the puzzle UI panel
  solution: "7483",          // canonical answer string; type "sequence" uses "2,0,3,1"
  maxAttempts: Infinity,     // no lockout; failed attempts cost +1 move
  hintsFor: ["hint_foyer_1", "hint_foyer_2"],   // hint IDs applicable to this puzzle
}
```

`checkAnswer(puzzle, rawInput)` normalises input (trim, lowercase, remove spaces) and returns `true | false`.

## Hint System

`js/engine/hints.js` exports:
- `HINTS` — flat array of all hint objects, keyed by hint ID.
- `nextHintFor(state)` — returns the most relevant undisplayed hint for the player's current position (first unsolved puzzle in current room → its first unused hint; falls back to any other room's first unsolved puzzle hint).
- `consumeHint(state)` — returns new state with `hintsUsed` incremented and the selected hint marked.

Hint budget: 3 per game session. The hint button is disabled when `hintsUsed === 3`.

## CSS Art and Animation Conventions

Room scenes are built as stacked `<div>` layers inside a fixed-aspect-ratio `.scene` container (4:3, max 800 × 600 px):

- Layer 0 (back): background gradient (sky/stone wall colour)
- Layer 1: architectural elements (arch, floor, shelves) via border/shadow tricks
- Layer 2: decorative items (portrait, clock, candles) as absolutely positioned `<div>` with pseudo-elements
- Layer 3: hotspot `<button>` elements, transparent overlay, positioned to match their visual

Animations defined in `css/rooms.css`:
- `@keyframes fog-drift` — a slow horizontal translate on a blurred radial-gradient pseudo-element
- `@keyframes candle-flicker` — alternating opacity + subtle scale on flame pseudo-element
- `@keyframes ghost-float` — slight vertical translate used on the win screen's ghost figure
- All animations wrapped in `@media (prefers-reduced-motion: no-preference)` so they only run when the user has not requested reduced motion.

## Timer Display

The HUD shows `MM:SS` in a monospaced typeface. When time remaining falls below 2 minutes, the display class switches to `.timer--warning` (amber). Below 30 seconds, `.timer--critical` (red, pulsing). `aria-live="polite"` on the timer element, with updates throttled to once every 30 seconds to avoid screen-reader noise — except for the final 10-second countdown, which updates every second and is `aria-live="assertive"`.
