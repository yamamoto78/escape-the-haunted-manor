# Design — Escape the Haunted Manor

## 1. Architecture Overview

The game is split into two completely independent layers separated by a hard module boundary.

**Engine layer** (`js/engine/`) — pure functions and plain data. No DOM, no `window`, no `localStorage`, no side effects. All game logic lives here: state transitions, puzzle checking, hint selection, timer arithmetic. Every engine function is importable by Node's `node:test` runner without a browser or jsdom.

**UI layer** (`js/ui/` + `js/main.js`) — reads engine state, writes DOM, plays audio, manages focus. It calls engine functions to get new state, then re-renders. It never mutates state directly.

```
  Browser Events
       │
       ▼
  js/ui/input.js          keyboard + pointer events
       │
       ▼  dispatch(action)
  js/engine/state.js      reduce(state, action) → newState
       │
       ▼  newState
  js/ui/renderer.js       writes DOM from newState
  js/engine/audio.js      plays sound cues
  js/persistence.js       writes localStorage
```

`js/main.js` is the only file that imports from both layers. It:
1. Imports the engine's `initialState` and `reduce`.
2. Holds the single mutable `let currentState` variable.
3. Exports a `dispatch(action)` function that calls `reduce`, updates `currentState`, calls `renderer.render(currentState)`, calls the audio cue, and calls `persistence.maybeSave(currentState)`.
4. Passes `dispatch` into `input.mount(dispatch)` so the UI can send actions.

This is intentionally the simplest possible unidirectional data flow — no reactive framework needed.

---

## 2. State Machine

### Top-level phases

```
 ┌─────────┐  START_GAME   ┌─────────┐  WIN_GAME   ┌─────┐
 │  TITLE  │ ────────────► │ PLAYING │ ──────────► │ WIN │
 └─────────┘               └────┬────┘             └─────┘
                                │  TIMER_EXPIRED
                                ▼
                           ┌──────┐   RESTART
                           │ LOSE │ ──────────► (back to TITLE)
                           └──────┘
                            WIN also has RESTART → TITLE
```

Pausing: pressing Escape toggles a `paused: boolean` flag on the PLAYING state without changing `phase`. The timer uses a `timerPausedAt` timestamp to subtract elapsed pause time from the deadline. This keeps pause simple without an extra top-level phase.

### PLAYING sub-state (the full state shape)

```js
{
  // top-level phase
  phase: "PLAYING",           // "TITLE" | "PLAYING" | "WIN" | "LOSE"

  // navigation
  currentRoom: "foyer",       // "foyer" | "library" | "study"

  // collections (serialisable as arrays; engine works with Sets)
  inventory: [],              // itemId[]
  usedItems: [],              // itemId[]
  solvedPuzzles: [],          // puzzleId[]
  displayedHints: [],         // hintId[]

  // counters
  hintsUsed: 0,               // 0–3
  moveCount: 0,

  // timer
  timerStartedAt: null,       // ms timestamp (Date.now()) set on START_GAME
  timerDurationMs: 900_000,   // 15 minutes
  timerPausedAt: null,        // non-null while paused
  totalPausedMs: 0,           // accumulated pause time

  // transient UI signals (not persisted, reset on render)
  lastMessage: null,          // { text, type: "info"|"success"|"fail" }
  activePuzzleId: null,       // which puzzle panel is open, or null
  inspectedItemId: null,      // which item inspect modal is open, or null
  paused: false,
}
```

### Derived computations (pure functions in `timer.js`)

```js
// timeRemainingMs: accounts for pauses
function timeRemainingMs(state, now) {
  if (state.timerStartedAt === null) return state.timerDurationMs;
  const elapsed = (state.timerPausedAt ?? now) - state.timerStartedAt - state.totalPausedMs;
  return Math.max(0, state.timerDurationMs - elapsed);
}

// score: floored at 0
function score(state, finishedAt) {
  const secsRemaining = Math.floor(timeRemainingMs(state, finishedAt) / 1000);
  return Math.max(0, secsRemaining * 10 - state.moveCount * 5);
}
```

### Reducer action types

| Action type | Payload | Effect |
|---|---|---|
| `START_GAME` | — | TITLE → PLAYING; set `timerStartedAt` |
| `NAVIGATE_ROOM` | `{ roomId }` | Update `currentRoom`; +1 move |
| `CLICK_HOTSPOT` | `{ hotspotId }` | Set `lastMessage` from hotspot description; +1 move |
| `PICK_UP_ITEM` | `{ itemId }` | Push to `inventory`; +1 move |
| `USE_ITEM` | `{ itemId, hotspotId }` | If valid: consume item, trigger effect; +1 move |
| `SUBMIT_PUZZLE` | `{ puzzleId, answer }` | If correct: add to `solvedPuzzles`; else +1 move |
| `SELECT_BOOK` | `{ letter }` | Bookcase puzzle only (phase PLAYING, `activePuzzleId === "library_bookcase_order"`, not yet solved): append `letter` to `puzzleBuffer`. Wrong prefix → `lastMessage` "The bookcase shudders but does not move." (type fail), buffer cleared, +1 move. Correct-so-far or complete prefix → buffer updated, `lastMessage` cleared, no move added. A complete sequence does not solve the puzzle — an explicit `SUBMIT_PUZZLE` is still required to confirm. Renderer guard: a book button whose letter is already in `puzzleBuffer` is ignored (no dispatch). |
| `RESET_BOOK` | — | Bookcase puzzle only (phase PLAYING, `activePuzzleId === "library_bookcase_order"`): clears `puzzleBuffer` and `lastMessage`. Does not close the puzzle panel and adds no move. |
| `REQUEST_HINT` | — | Increment `hintsUsed`; push hint ID to `displayedHints` |
| `TIMER_EXPIRED` | — | PLAYING → LOSE |
| `WIN_GAME` | `{ finishedAt }` | PLAYING → WIN; compute and store final score |
| `RESTART` | — | Any → TITLE (full reset) |
| `PAUSE_TOGGLE` | — | Toggle `paused`; manage `timerPausedAt` / `totalPausedMs` |

---

## 3. Room Definitions

### Room: Foyer (`foyer`)

**Flavour description:** "You come to your senses in a draughty entrance hall. A single gas lamp gutters on the wall. Cobwebs drape the coat rack. At the far end, an iron-banded front door stands firmly locked. Something scratched into the plaster reads: *Look among the hanging cloaks.*"

**Exits:** library

**Ambient track:** `creak`

**CSS scene composition:**
- Background: radial gradient `#0a0a0f` (centre) → `#1a1020` (edges), stone-texture illusion via repeating linear-gradient stripes at 2 % opacity
- Arch: two tall `::before`/`::after` pseudo-columns in `#2a2030`, box-shadow inset for depth
- Gas lamp: a `<div class="lamp">` with an amber radial gradient glow and `candle-flicker` animation on its `::after` flame
- Fog layer: `::before` on `.scene-foyer` with radial gradient, `fog-drift` animation

**Hotspots:**

| ID | Label | Type | Notes |
|---|---|---|---|
| `foyer_portrait` | Dusty Portrait | examine | Nameplate reads "VII" — clue digit 7 |
| `foyer_clock` | Grandfather Clock | examine | Clock hands show 10:35 (a cracked IV hand at VIII = 4+8 misread? See puzzle R-027). Provides digits 4 and 8 |
| `foyer_coat_rack` | Coat Rack | pick_up | Produces `brass_key`; has 3 visible hooks — clue digit 3; inscription clue on plaster |
| `foyer_front_door` | Front Door | puzzle | puzzle_id `foyer_front_door_code`; lockedUntil all 4 prerequisite puzzles |
| `foyer_exit_library` | Go to Library | navigate | roomId `library` |

### Room: Library (`library`)

**Flavour description:** "Floor-to-ceiling shelves loom over you, crammed with leather-bound volumes. The smell of old paper and candle wax is thick. A glass-fronted case in the corner is locked shut. Near the writing desk a half-burnt candle illuminates a single sheet of paper."

**Exits:** foyer, study (study locked until `library_bookcase_order` solved)

**Ambient track:** `creak`

**CSS scene composition:**
- Background: `#0d0b08` base with warm sepia gradient suggesting shelves receding into shadow
- Shelves: stacked `<div>` rows with repeating `linear-gradient` in muted browns to simulate book spines
- Glass case: `<div class="glass-case">` with a `backdrop-filter: blur(2px)` and `border: 2px solid #5a4a30`
- Writing desk: angled top via `clip-path: polygon(...)` in dark oak colour

**Hotspots:**

| ID | Label | Type | Notes |
|---|---|---|---|
| `library_bookcase` | Ancient Bookcase | puzzle | puzzle_id `library_bookcase_order`; requires `riddle_scroll` in inventory |
| `library_glass_case` | Locked Glass Case | use_item | itemRequired `brass_key`; produces `riddle_scroll` on use |
| `library_writing_desk` | Writing Desk | examine | Reveals clue note about candle sequence; `lockedUntil: "library_bookcase_order"` |
| `library_exit_foyer` | Go to Foyer | navigate | roomId `foyer` |
| `library_exit_study` | Go to Study | navigate | roomId `study`; blocked until `library_bookcase_order` solved |

### Room: Study (`study`)

**Flavour description:** "The study is cold and still. Five tall candelabra stand in a row before a stone fireplace, each candle unlit. A cracked mirror hangs above the mantelpiece, its surface mottled with age. In the corner, an iron safe sits on a wooden plinth, its dial gleaming."

**Exits:** library

**Ambient track:** `creak`

**CSS scene composition:**
- Background: `#080808` near-black with a fireplace arch (unlit: dark grey) using `clip-path`
- Five candelabra: five `<div class="candelabra">` spaced evenly, each with a `::after` flame pseudo-element initially `opacity: 0`; when lit class `.lit` is added, flame becomes `opacity: 1` with `candle-flicker` animation
- Mirror: `<div class="mirror">` with `border: 4px solid #3a3040`, `transform: perspective(400px) rotateY(-3deg)`, mirrored text via `transform: scaleX(-1)` on inner `<span>`
- Safe: `<div class="safe">` dark metal, with a circular dial drawn using `border-radius: 50%` and tick marks via `box-shadow`

**Hotspots:**

| ID | Label | Type | Notes |
|---|---|---|---|
| `study_candelabra` | Five Candelabra | puzzle | puzzle_id `study_candle_sequence` |
| `study_mirror` | Cracked Mirror | puzzle | puzzle_id `study_mirror_word`; reveals "39" on solve |
| `study_safe` | Iron Safe | puzzle | puzzle_id `study_safe_combination`; lockedUntil both study puzzles; this IS the WIN trigger |
| `study_exit_library` | Go to Library | navigate | roomId `library` |

---

## 4. Item Definitions

| ID | Name | Description | CSS class | Usable on |
|---|---|---|---|---|
| `brass_key` | Brass Key | "An old tarnished key. The bow is shaped like a crescent moon. A number is scratched faintly on the shaft — too worn to read." | `item-brass-key` | `library_glass_case` |
| `riddle_scroll` | Riddle Scroll | "A rolled parchment tied with black ribbon. It bears a rhyme: *First comes the beast, then the echo, then the shadow, then the chronicle, then the primer.*" | `item-riddle-scroll` | `library_bookcase` (auto-referenced when puzzle opened) |

Items are displayed in the inventory bar as small labelled icon-buttons (CSS art: the key is a `border-radius` rectangle with a circle at one end; the scroll is a rolled rectangle with curled edges via `box-shadow`).

---

## 5. Puzzle Definitions (complete)

### P1 — `foyer_coat_rack_key` (Foyer puzzle 1)

```
type:     pick_up  (not a code puzzle — just an item discovery)
roomId:   foyer
hotspot:  foyer_coat_rack
produces: brass_key
```

No input required. The player clicks the Coat Rack; the system produces the brass key. Counts as puzzle 1 for chain purposes. Marked solved in `solvedPuzzles` when item is picked up.

### P2 — `foyer_front_door_code` (Foyer puzzle 2)

```
type:      digit_code
roomId:    foyer
hotspot:   foyer_front_door
solution:  "7483"
prompt:    "Four iron digits are set into the door. Enter the combination to unlock it."
lockedUntil: ["library_glass_case", "library_bookcase_order",
               "study_candle_sequence", "study_mirror_word"]
```

Clue sources:
- `7` → portrait nameplate "VII" (Roman numeral)
- `4` → clock shows "IV" (Roman numeral on cracked hand; IV = 4)
- `8` → clock face shows hand pointing at "VIII" (the numeral at that position = 8)
- `3` → three hooks on the coat rack

Solving this puzzle triggers `WIN_GAME`.

### P3 — `library_glass_case` (Library puzzle 1)

```
type:      use_item
roomId:    library
hotspot:   library_glass_case
itemRequired: brass_key
consumes:  brass_key
produces:  riddle_scroll
```

No code input. Use brass key → case opens → scroll appears. Marked solved when item is consumed and scroll produced.

### P4 — `library_bookcase_order` (Library puzzle 2)

```
type:      sequence
roomId:    library
hotspot:   library_bookcase
solution:  "B,E,A,C,D"
prompt:    "Five ancient volumes. The scroll says: first the beast, then the echo,
            then the shadow, then the chronicle, then the primer.
            Click each book in the correct order."
requires:  riddle_scroll in inventory (checked before showing puzzle UI)
```

The five books (displayed as labelled spines):
- A: "Almanac of Shadows" (the Shadow)
- B: "Bestiary of the Damned" (the Beast)
- C: "Chronicles of Dusk" (the Chronicle)
- D: "Demonology Primer" (the Primer)
- E: "Echoes of the Abyss" (the Echo)

Riddle solution:
1. Beast → B
2. Echo → E
3. Shadow → A
4. Chronicle → C
5. Primer → D

Answer string: `"B,E,A,C,D"`

`checkAnswer` normalises: uppercase, strip spaces, sort only canonical form `"B,E,A,C,D"` exact match (order matters — this is a sequence, not a set).

Solving unlocks the Study exit and reveals the Writing Desk note.

### P5 — `study_candle_sequence` (Study puzzle 1)

```
type:      sequence
roomId:    study
hotspot:   study_candelabra
solution:  "1,3,5,2,4"
prompt:    "Five unlit candles stand before you. The writing desk note reads:
            'Light them as the clock face read — hour digit, then each minute digit,
            then the ornamental chime marks.' The clock showed 10:35.
            Ignore zero; the clock bears chime marks at positions 2 and 4."
```

Derivation:
- Clock reads 10:35
- Hour digit: 1 (ignore the 0)
- Minute digits: 3, 5
- Ornamental chime marks: at positions 2 and 4 on the clock face
- Sequence: 1, 3, 5, 2, 4

The candelabra UI shows five buttons labelled 1–5. The player clicks them in sequence; a clicked candle lights up. Any wrong click (a candle lit out of order) extinguishes all and resets the input buffer (the state's sequence buffer, not the whole puzzle state). The sequence buffer is stored in a transient field `puzzleBuffer: []` on the PLAYING state (reset to `[]` on each wrong click, cleared on solve). `puzzleBuffer` is an array of candle numbers clicked so far; the engine checks after each click whether it matches the prefix of `"1,3,5,2,4"`.

Solving produces the `study_key` item (a small iron key found in a hidden compartment beneath candle 3).

### P6 — `study_mirror_word` (Study puzzle 2)

```
type:      word
roomId:    study
hotspot:   study_mirror
solution:  "department"
prompt:    "The mirror's surface bears a word written in reverse: TNEMTRAPED.
            What does the mirror truly show?"
```

`checkAnswer` normalises to lowercase, trims whitespace. Accepts `"department"` only.

Solving etches "39" onto the mirror frame (a CSS class `.mirror--solved` adds a visible `::after` label). The number 39 is the first half of the safe combination. The second half, 17, is hidden on the back of the Riddle Scroll (its item description includes the note: "On the reverse, in tiny script: *…and the other half is seventeen.*").

Safe combination: `3917` (concatenate 39 and 17).

### P6b — `study_safe_combination` (Study final puzzle — WIN trigger)

```
type:      digit_code
roomId:    study
hotspot:   study_safe
solution:  "3917"
prompt:    "A four-digit dial on the iron safe. The mirror gave you two digits;
            the scroll whispers the other two."
lockedUntil: ["study_candle_sequence", "study_mirror_word"]
```

Solving this puzzle dispatches `WIN_GAME`. It does not trigger a room transition; the win screen overlays immediately.

> Note: This makes 7 puzzle objects total (P1 through P6b). The requirement of "6 puzzles" maps to 6 player-facing challenges; P6 (mirror) and P6b (safe) together form the Study's second challenge pair. P1 is an item discovery. The implementation tracks all as `puzzleId` entries in `solvedPuzzles`.

---

## 6. Hint Bank

Three global hints, dispensed in order of relevance:

**hint_1** — `id: "hint_foyer_clues"`
> "Three things in this very room tell you the numbers. Look at the portrait nameplate — it speaks in Roman numerals. Count the hooks on the coat rack. And study both hands of the grandfather clock."

Relevant to: `foyer_front_door_code`

**hint_2** — `id: "hint_library_scroll"`
> "The scroll in the locked glass case speaks plainly — it names each book by creature or subject. The passage to the Study will not open until every book stands in its ordained place. The beast comes before the echo."

Relevant to: `library_bookcase_order`

**hint_3** — `id: "hint_study_safe"`
> "The cracked mirror gave you two digits; the rolled scroll whispers the other two on its reverse. Put them together — mirror first, scroll second — and the safe will yield."

Relevant to: `study_safe_combination`

`nextHintFor(state)` logic:
1. If any Foyer puzzle unsolved → return `hint_foyer_clues` (if not yet displayed).
2. Else if any Library puzzle unsolved → return `hint_library_scroll` (if not yet displayed).
3. Else → return `hint_study_safe` (if not yet displayed).
4. If the most relevant hint is already displayed, return the next undisplayed one in the array.
5. If all hints displayed, return `null` (button disabled).

---

## 7. UI Layout

### Overall page structure

```
<body>
  <a href="#game" class="skip-link">Skip to game</a>
  <div id="game" class="game-container">
    <header class="hud">
      <span class="room-name">…</span>
      <span class="timer" aria-live="polite">15:00</span>
      <span class="best-time">Best: —</span>
      <button class="btn-hint">💡 Hint (3)</button>
      <button class="btn-mute">🔊 Sound On</button>
      <span class="move-count">Moves: 0</span>
    </header>
    <main class="play-area">
      <div class="scene" aria-label="…room name…">
        <!-- CSS art layers + hotspot buttons -->
      </div>
      <div class="text-panel" aria-live="polite">
        <!-- description / puzzle / message text -->
      </div>
    </main>
    <footer class="inventory-bar" aria-label="Inventory">
      <!-- item buttons -->
    </footer>
  </div>
  <!-- Modals injected here by modals.js -->
</body>
```

### Responsive layout

`.game-container` uses CSS Grid: `grid-template-rows: auto 1fr auto`. The `.play-area` splits with `grid-template-columns: 3fr 2fr` on viewports ≥ 700 px wide; below 700 px it stacks vertically (scene on top, text panel below), and the HUD collapses the best-time display.

The `.scene` maintains a 4:3 aspect ratio via `aspect-ratio: 4/3` and `max-width: 800px`.

### Single-dispatch invariant

Scene and inventory clicks are dispatched **exactly once**, via the delegated listeners in `js/ui/input.js` (the `.scene` listener and the `.inventory-bar` listener). `js/ui/renderer.js` builds hotspot `<button>` elements and inventory `<button>` elements but attaches **no** action listeners to them. Because hotspot buttons are `<button>` elements, keyboard activation (Space/Enter) fires a `click` event that naturally bubbles to the delegated scene listener, so keyboard access is unaffected. Never add `stopPropagation` to hotspot or inventory buttons.

### Puzzle panel

When a puzzle is active, the `.text-panel` renders:

```html
<div class="puzzle-panel" role="group" aria-labelledby="puzzle-heading">
  <h2 id="puzzle-heading">…puzzle name…</h2>
  <p class="puzzle-prompt">…prompt text…</p>
  <!-- for digit_code: -->
  <input type="text" inputmode="numeric" maxlength="4" aria-label="Enter 4-digit code">
  <button class="btn-submit">Try It</button>
  <!-- for sequence (bookcase): rendered as 5 book-spine buttons -->
  <!-- for sequence (candles): controlled by scene hotspot buttons directly -->
  <!-- for word: -->
  <input type="text" aria-label="Your answer">
  <button class="btn-submit">Try It</button>
  <button class="btn-cancel">← Back</button>
  <p class="puzzle-feedback" aria-live="assertive"></p>
</div>
```

---

## 8. Spooky Visual Design

### Colour palette

| Token | Hex | Use |
|---|---|---|
| `--clr-void` | `#060608` | Deepest background |
| `--clr-stone` | `#1a1820` | Room background mid |
| `--clr-shadow` | `#2a2535` | Walls, panels |
| `--clr-wood` | `#3a2a18` | Shelves, desk surfaces |
| `--clr-candle` | `#c8820a` | Lamp glow, candle flame |
| `--clr-parchment` | `#e8d9b0` | Text panel background |
| `--clr-ink` | `#1a1510` | Body text on parchment |
| `--clr-bone` | `#d4c89a` | Secondary text |
| `--clr-blood` | `#8b1a1a` | Error / critical state |
| `--clr-moss` | `#2a4a2a` | Success / solved state |
| `--clr-amber` | `#c87820` | Warning state |
| `--clr-silver` | `#9090a8` | Borders, dividers |
| `--clr-focus` | `#e0c060` | Focus ring (high contrast on dark) |

### Typography

```css
:root {
  --font-display: ui-serif, "Georgia", "Times New Roman", serif;
  --font-body:    ui-serif, "Georgia", serif;
  --font-mono:    ui-monospace, "Courier New", monospace;
}
```

- Room name, win/lose headings: `--font-display`, 1.8–2.4 rem, `letter-spacing: 0.05em`
- HUD timer: `--font-mono`, 1.4 rem
- Text panel / flavour text: `--font-body`, 1 rem, line-height 1.6
- Puzzle inputs: `--font-mono`, 1.2 rem
- In-world inscriptions (mirror text, scroll): `--font-mono`, italic, slightly smaller

### CSS Keyframe Animations

All wrapped in `@media (prefers-reduced-motion: no-preference)`.

**`fog-drift`** (12 s, ease-in-out, infinite, alternate):
```css
@keyframes fog-drift {
  from { transform: translateX(-8%) scaleX(1.0); opacity: 0.08; }
  to   { transform: translateX( 8%) scaleX(1.08); opacity: 0.14; }
}
```
Applied to `.scene::before` pseudo-element: a large radial-gradient of `rgba(180,160,220,0.15)` centred mid-scene.

**`candle-flicker`** (0.12 s, ease-in-out, infinite, alternate):
```css
@keyframes candle-flicker {
  from { opacity: 0.85; transform: scaleX(0.9) scaleY(1.05); }
  to   { opacity: 1.0;  transform: scaleX(1.1) scaleY(0.95); }
}
```
Applied to `.lamp::after` and `.candelabra.lit::after`.

**`timer-pulse`** (0.6 s, ease-in-out, infinite, alternate):
```css
@keyframes timer-pulse {
  from { opacity: 1.0; }
  to   { opacity: 0.4; }
}
```
Applied to `.timer--critical`.

**`ghost-float`** (3 s, ease-in-out, infinite, alternate):
```css
@keyframes ghost-float {
  from { transform: translateY(0); }
  to   { transform: translateY(-12px); }
}
```
Applied to `.win-ghost` CSS art figure on the win screen.

**`door-open`** (1.2 s, ease-in, forwards):
```css
@keyframes door-open {
  from { transform: perspective(600px) rotateY(0deg); }
  to   { transform: perspective(600px) rotateY(-75deg); }
}
```
Applied to `.scene-foyer .front-door` when WIN_GAME is dispatched, before the win overlay appears.

---

## 9. Sound Design

All sounds synthesised on demand via the Web Audio API. No files. `audio.js` exports a single `play(soundId)` function. If `AudioContext` is unavailable, `play` is a no-op.

### Sound recipes

**`creak`** — room entry ambience (plays once, fades out):
- `OscillatorNode` type `sawtooth`, frequency sweep 60 Hz → 40 Hz over 0.8 s
- `BiquadFilterNode` type `lowpass`, cutoff 300 Hz, Q 8
- `GainNode` envelope: attack 0 s, sustain 0.3, release 0.5 s

**`click`** — hotspot interaction:
- `OscillatorNode` type `sine`, frequency 880 Hz, duration 0.06 s
- Gain envelope: attack 0.002 s, decay 0.058 s to 0

**`success`** — puzzle solved (ascending arpeggio C5–E5–G5):
- Three `OscillatorNode`s type `triangle`: 523 Hz, 659 Hz, 784 Hz
- Scheduled 0 s, 0.12 s, 0.24 s offsets; each 0.15 s duration
- Gain envelope per note: attack 0.01 s, decay 0.14 s

**`fail`** — wrong answer (descending minor second):
- Two `OscillatorNode`s type `square`: 220 Hz then 207 Hz
- Scheduled 0 s, 0.18 s; each 0.15 s duration, slight detuning (-10 cents)
- Gain: attack 0.005 s, decay 0.14 s

**`tick`** — quiet clock tick every 60 seconds:
- `OscillatorNode` type `sine`, 1200 Hz, 0.03 s
- Gain: 0.08 (very quiet), attack 0 s, decay 0.03 s

**`warning`** — low drone when < 30 s remain (looping, stops on win/lose/mute):
- `OscillatorNode` type `sawtooth`, 55 Hz (low A)
- `BiquadFilterNode` lowpass, cutoff 200 Hz
- Gain 0.12, looping via `oscillator.start()` / `oscillator.stop()` lifecycle

**`win`** — five-note ascending fanfare (C5–D5–E5–G5–C6):
- `OscillatorNode` type `triangle`: 523, 587, 659, 784, 1046 Hz
- Scheduled 0 s, 0.15 s, 0.30 s, 0.45 s, 0.60 s; each 0.25 s
- Gain envelope per note: attack 0.01 s, sustain 0.2 s, decay 0.04 s

---

## 10. Persistence Module (`js/persistence.js`)

```js
const KEY = "haunted-manor:bestTime";

// Returns null if no record or parse fails
function loadBestTime() { … }

// Saves only if score > current best; swallows exceptions
function maybeSave(state, finishedAt) { … }

// Clears the record (dev/debug use)
function clearBestTime() { … }
```

Stored object shape:
```json
{
  "timeRemainingMs": 423000,
  "moveCount": 31,
  "score": 4075,
  "achievedAt": "2026-10-31T23:14:00.000Z"
}
```

---

## 11. Error Handling

| Scenario | Handling |
|---|---|
| `localStorage` throws (private mode, quota) | `try/catch` in `persistence.js`; game continues without persistence; no user-visible error |
| `AudioContext` not available | `try/catch` in `audio.js`; `play()` becomes no-op; mute button shows "No Audio" disabled |
| `AudioContext` suspended by browser autoplay policy | `audio.js` defers first sound until first user gesture (pointer or key event); `AudioContext.resume()` called in `main.js` input handler |
| Invalid `localStorage` JSON | `JSON.parse` in `try/catch`; falls back to null best time |
| Hotspot used with wrong item | Handled by reducer: returns message, no state change |
| Puzzle submitted with empty input | `checkAnswer` returns false; treated as wrong answer; +1 move |
| Timer fires while puzzle modal open | `TIMER_EXPIRED` closes any open modal, transitions to LOSE |
| `reduce(state, unknownAction)` | Default case returns state unchanged (defensive) |

---

## 12. Testing Strategy

### Unit Tests

**`tests/state.test.js`** — reducer transitions:
- `START_GAME` from TITLE → PLAYING; `timerStartedAt` set; inventory empty.
- `NAVIGATE_ROOM` increments `moveCount`; updates `currentRoom`.
- `NAVIGATE_ROOM` to locked Study (before `library_bookcase_order` solved) → returns state unchanged + message.
- `PICK_UP_ITEM` adds to inventory; `moveCount` +1.
- `PICK_UP_ITEM` when inventory full (8 items) → no change, message set.
- `USE_ITEM` with correct item on correct hotspot → item consumed, puzzle triggered.
- `USE_ITEM` with wrong item → no change, message "That doesn't seem to work here."
- `SUBMIT_PUZZLE` correct → puzzle added to `solvedPuzzles`; `moveCount` +1.
- `SUBMIT_PUZZLE` incorrect → `moveCount` +1; puzzle not in `solvedPuzzles`.
- `WIN_GAME` → phase changes to "WIN"; score computed correctly.
- `TIMER_EXPIRED` → phase changes to "LOSE".
- `RESTART` → returns exact initial state shape.
- `REQUEST_HINT` at hintsUsed=2 → hintsUsed becomes 3; hint ID in `displayedHints`.
- `REQUEST_HINT` at hintsUsed=3 → state unchanged.

**`tests/puzzles.test.js`** — `checkAnswer`:
- `foyer_front_door_code`: "7483" ✓; "7482" ✗; " 7483 " ✓ (trim); "7483\n" ✓.
- `library_bookcase_order`: "B,E,A,C,D" ✓; "b,e,a,c,d" ✓ (case-insensitive); "B,E,A,D,C" ✗.
- `study_candle_sequence`: "1,3,5,2,4" ✓; "13524" ✗ (must be comma-separated); "1,3,5,2,4 " ✓.
- `study_mirror_word`: "department" ✓; "DEPARTMENT" ✓; "Department" ✓; "deparment" ✗.
- `study_safe_combination`: "3917" ✓; "3918" ✗; "39 17" ✗.

**`tests/hints.test.js`** — `nextHintFor`:
- Initial state → returns `hint_foyer_clues`.
- State with foyer puzzles solved, library unsolved → `hint_library_scroll`.
- All puzzles solved → returns `null`.
- State with `hintsUsed=3` → `nextHintFor` returns `null`.
- State with `displayedHints=["hint_foyer_clues"]` → returns `hint_library_scroll`.

**`tests/timer.test.js`** — `timeRemainingMs`:
- At `timerStartedAt = T`, `now = T` → returns 900_000.
- At `now = T + 500_000` → returns 400_000.
- At `now = T + 950_000` → returns 0 (floored, not negative).
- Paused at `T + 100_000`, resumed at `T + 200_000`, checked at `T + 300_000` → returns 700_000 (100 s pause excluded).
- `score` with 423 s remaining, 31 moves → `4230 − 155 = 4075`.
- `score` with result below 0 → returns 0.

### Property-Based Tests

**`tests/props/reachability.test.js`**

Asserts: from `initialState`, there exists a finite action sequence that solves every puzzle. Implementation: execute the known-correct solution walkthrough as a fixed action sequence (not random) and assert that after all actions, `state.solvedPuzzles` contains all 7 puzzle IDs and `state.phase === "WIN"`.

Also: generate 500 random valid action sequences (using the mulberry32 PRNG in `helpers.js`) and assert that none of them cause the reducer to throw an exception — the game is crash-proof under arbitrary input.

**`tests/props/invariants.test.js`**

Asserts over 1000 random action sequences:
- `inventory.length` is always 0–8.
- `hintsUsed` is always 0–3.
- `timeRemainingMs(state, state.timerStartedAt)` is always exactly `timerDurationMs` (900_000) immediately after `START_GAME`.
- `moveCount` is always ≥ 0 and never decrements.
- `solvedPuzzles` items are always drawn from the known set of 7 puzzle IDs.
- `usedItems` is always a subset of the known item ID set.
- Once in `phase === "WIN"` or `phase === "LOSE"`, no action except `RESTART` changes the phase.

### Manual Verification Checklist (in `README.md`)

```
[ ] Open index.html — Foyer renders, timer starts, no network requests in DevTools
[ ] Click Dusty Portrait — description shown, move count 1
[ ] Click Coat Rack — brass key added to inventory, move count 2
[ ] Click Front Door (without prerequisites) — locked message shown
[ ] Navigate to Library — Library scene renders
[ ] Use brass key on glass case — scroll added, key removed
[ ] Read scroll — riddle visible in description
[ ] Click bookcase — puzzle panel opens
[ ] Submit wrong order — rejection message, move +1
[ ] Submit B,E,A,C,D — success, Study exit unlocked
[ ] Read writing desk note — candle sequence hint visible
[ ] Navigate to Study — Study scene renders
[ ] Click candles in wrong order — all candles extinguish, reset
[ ] Click candles 1→3→5→2→4 — all lit, success
[ ] Click mirror — mirror puzzle opens
[ ] Submit "DEPARTMENT" — success, "39" appears on frame
[ ] Read scroll description ("seventeen") — combine into 3917
[ ] Click safe — combination puzzle opens
[ ] Submit 3917 — WIN screen appears
[ ] Win screen shows time remaining, move count, score
[ ] Confirm best time saved to localStorage
[ ] Click Play Again — game resets
[ ] Let timer expire — LOSE screen appears
[ ] Tab through all hotspots — all reachable by keyboard
[ ] Mute toggle — sound stops/starts
[ ] prefers-reduced-motion enabled — animations absent
[ ] Mobile viewport (375 px wide) — layout stacks, game playable
```
