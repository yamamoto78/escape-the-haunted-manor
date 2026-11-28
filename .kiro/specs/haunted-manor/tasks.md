# Implementation Tasks — Escape the Haunted Manor

Tasks are numbered T-01 onwards. Each task references the requirements it satisfies (R-nnn) and the design sections it implements. Complete tasks roughly in order; later tasks depend on earlier ones. Test tasks (T-20 onwards) may be written in parallel with implementation tasks.

---

## Phase 1 — Project Scaffold

### T-01 Initialise repo and file skeleton
Create all directories and empty placeholder files matching the layout in `tech.md` and `structure.md`:
`index.html`, `css/game.css`, `css/rooms.css`, `css/a11y.css`, `js/main.js`, `js/engine/state.js`, `js/engine/puzzles.js`, `js/engine/rooms.js`, `js/engine/hints.js`, `js/engine/timer.js`, `js/engine/audio.js`, `js/ui/renderer.js`, `js/ui/input.js`, `js/ui/modals.js`, `js/persistence.js`, `tests/helpers.js`, `tests/state.test.js`, `tests/puzzles.test.js`, `tests/hints.test.js`, `tests/timer.test.js`, `tests/props/reachability.test.js`, `tests/props/invariants.test.js`, `README.md`, `LICENSE`.
Satisfies: (foundation for all requirements); tech.md file layout.

### T-02 Write `index.html` shell
Single HTML5 document. `<head>` loads `css/game.css`, `css/rooms.css`, `css/a11y.css` as `<link rel="stylesheet">`. `<body>` contains the full static DOM structure as defined in design.md §7 (skip link, `.game-container`, `.hud`, `.play-area`, `.scene`, `.text-panel`, `.inventory-bar`). `<script type="module" src="js/main.js">` at bottom of body. No inline styles, no inline scripts.
Satisfies: R-001, R-056; design.md §7.

---

## Phase 2 — Engine: Pure Logic

### T-03 Implement `js/engine/rooms.js`
Export `ROOMS` — an array of three room objects (foyer, library, study) with all hotspot and exit data as defined in design.md §3. Export `ITEMS` — the two item objects (brass_key, riddle_scroll) as defined in design.md §4. No DOM, no imports from ui/.
Satisfies: R-005, R-011, R-012, R-013; design.md §3–4.

### T-04 Implement `js/engine/puzzles.js`
Export `PUZZLES` — array of all 7 puzzle objects with IDs, types, solutions, prompts, `lockedUntil` guards, as defined in design.md §5. Export `checkAnswer(puzzle, rawInput)` — normalises input (trim, lowercase) and returns boolean. Export `PUZZLE_IDS` — Set of all valid puzzle ID strings.
Satisfies: R-021 through R-032; design.md §5.

### T-05 Implement `js/engine/hints.js`
Export `HINTS` — array of 3 hint objects as defined in design.md §6. Export `nextHintFor(state)` — returns the most relevant undisplayed hint object or `null` as per the priority logic in design.md §6. Export `consumeHint(state)` — returns new state with `hintsUsed` incremented and hint ID added to `displayedHints`.
Satisfies: R-033 through R-036; design.md §6.

### T-06 Implement `js/engine/timer.js`
Export `timeRemainingMs(state, now)` and `score(state, finishedAt)` as defined in design.md §2 (derived computations). Handle pause offset arithmetic. Neither function touches DOM or Date.now() directly (callers pass `now`).
Satisfies: R-037, R-040 through R-041; design.md §2.

### T-07 Implement `js/engine/state.js`
Export `initialState` — the starting TITLE-phase state object. Export `reduce(state, action)` — a `switch` on `action.type` covering all 11 action types defined in structure.md. Export action creator functions (`startGame()`, `navigateRoom(roomId)`, `clickHotspot(hotspotId)`, `pickUpItem(itemId)`, `useItem(itemId, hotspotId)`, `submitPuzzle(puzzleId, answer)`, `requestHint()`, `timerExpired()`, `winGame(finishedAt)`, `restart()`, `pauseToggle()`). The reducer imports from `puzzles.js`, `rooms.js`, `hints.js`, and `timer.js` but nothing from `ui/`.
Satisfies: R-002, R-003, R-006, R-010, R-015 through R-025, R-033, R-037, R-040, R-042 through R-046; design.md §2.

---

## Phase 3 — Persistence and Audio

### T-08 Implement `js/persistence.js`
Export `loadBestTime()`, `maybeSave(state, finishedAt)`, and `clearBestTime()` as defined in design.md §10. All `localStorage` access wrapped in `try/catch`. Silently no-op on failure.
Satisfies: R-047 through R-049; design.md §10.

### T-09 Implement `js/engine/audio.js`
Export `play(soundId)` and `setMuted(bool)` / `isMuted()`. Implement all 7 sound recipes as defined in design.md §9: `creak`, `click`, `success`, `fail`, `tick`, `warning`, `win`. Wrap `AudioContext` construction in `try/catch`; if unavailable, `play` is a no-op and `isMuted()` returns a sentinel that the UI uses to show "No Audio". The `warning` drone uses a module-level oscillator instance that is started/stopped as the state changes (called from `main.js`, not from the engine reducer).
Satisfies: R-057 through R-060; design.md §9.

---

## Phase 4 — UI Layer

### T-10 Implement `js/ui/renderer.js`
Export `render(state)`. On each call: update `.room-name`, update `.timer` text and classes (`.timer--warning`, `.timer--critical`), update `.move-count`, update `.best-time`, render the correct room scene (apply room-specific CSS class to `.scene`), render hotspot buttons with correct `aria-label` and enabled/disabled state, render `.inventory-bar` contents, render `.text-panel` (description text or active puzzle panel). Re-render is a full repaint of changed regions — no virtual DOM, just targeted `innerHTML` / `textContent` / `classList` updates on stable container elements.
Satisfies: R-001, R-004, R-006, R-014, R-022, R-037 through R-039; design.md §7.

### T-11 Implement puzzle panel rendering in `renderer.js`
When `state.activePuzzleId` is set, render the appropriate puzzle UI inside `.text-panel`: digit input + submit button for `digit_code`; five labelled book-spine buttons for `library_bookcase_order`; (candles are rendered as hotspot scene buttons, not in the text panel); text input + submit button for `word`. Include a cancel/back button that dispatches `clickHotspot` with `null` to clear `activePuzzleId`. Render `puzzleBuffer` state for the candle sequence (lit candles reflect `state.puzzleBuffer`).
Satisfies: R-022 through R-025; design.md §7.

### T-12 Implement `js/ui/input.js`
Export `mount(dispatch)`. Attach event listeners to the document for: pointer clicks (delegate to hotspot buttons and inventory items), keyboard navigation (Tab order is natural DOM order; Enter/Space activates focused button), Escape key (dispatch `pauseToggle()`). Attach the hint button, mute button, and in-puzzle submit/cancel buttons. All handlers call `dispatch` from the engine.
Satisfies: R-050; design.md §7.

### T-13 Implement `js/ui/modals.js`
Export `openModal(config)` and `closeModal()`. Config includes: `id`, `title`, `body` (HTML string), `buttons` array. Modal is inserted into the DOM with `role="dialog"`, `aria-modal="true"`, `aria-labelledby`. On open: trap focus (loop Tab within modal). On close: return focus to `config.triggerElement`. Used for: item inspect overlays (R-019), hint display (R-033), win screen (R-042), lose screen (R-045).
Satisfies: R-019, R-033, R-042, R-045, R-051, R-053; design.md §7.

### T-14 Wire `js/main.js`
Boot sequence: import engine and UI modules; call `loadBestTime()`; create `let currentState = initialState`; define `dispatch(action)` that runs `reduce → audio cue → persist → render`; call `input.mount(dispatch)`; call `renderer.render(currentState)` for initial paint. Set up the 1-second `setInterval` timer loop that calls `dispatch(timerExpired())` when `timeRemainingMs` reaches 0 and updates the timer display DOM every second. Pass `currentState` and `dispatch` to the interval so it always reads the latest state.
Satisfies: R-001, R-002, R-037, R-040, R-041; design.md §1.

---

## Phase 5 — CSS and Visual Design

### T-15 Implement `css/game.css`
Write all layout rules: `.game-container` grid, `.hud` flexbox row, `.play-area` two-column grid (3fr / 2fr, stacks below 700 px), `.text-panel` prose styles, `.inventory-bar` flex row, `.puzzle-panel` layout, button base styles, modal overlay and dialog styles. Apply colour palette as CSS custom properties (`:root` vars from design.md §8). Apply typography (font stacks, sizes, line-heights).
Satisfies: R-054; design.md §7–8.

### T-16 Implement `css/rooms.css`
Write CSS art for all three room scenes. Each room gets a `.scene-foyer`, `.scene-library`, `.scene-study` class applied to `.scene`. Implement all CSS art layers (background gradient, architectural elements, decorative items) as described in design.md §3. Position all hotspot buttons absolutely within `.scene` to overlay their visual counterparts. Write all four keyframe animations (`fog-drift`, `candle-flicker`, `timer-pulse`, `ghost-float`, `door-open`) wrapped in `@media (prefers-reduced-motion: no-preference)`. Style candelabra lit/unlit states, mirror solved state, win-screen ghost.
Satisfies: R-055; design.md §3, §8.

### T-17 Implement `css/a11y.css`
`:focus-visible` focus rings using `--clr-focus` outline, 3 px offset. `.skip-link` (visually hidden until focused). `@media (prefers-reduced-motion: reduce)` block that sets all `animation-duration` and `transition-duration` to `0.01ms` or `none`. Colour-contrast audit: verify all foreground/background text pairings meet WCAG AA (4.5:1 body, 3:1 large text) using documented values. `aria-live` region classes.
Satisfies: R-050, R-054, R-055, R-056; design.md §8.

---

## Phase 6 — Tests

### T-18 Write `tests/helpers.js`
Implement `mulberry32(seed)` — returns a seeded PRNG function that yields floats in [0, 1). Implement `randomAction(prng, state)` — returns a random action object drawn from the set of legal action types with plausible payloads (room IDs from `ROOMS`, item IDs from `ITEMS`, puzzle IDs from `PUZZLES`, random 4-char strings for answers). Implement `runActions(initialState, actions)` — folds an array of actions through `reduce` and returns the final state. These helpers have zero external dependencies.
Satisfies: testing strategy (design.md §12).

### T-19 Write `tests/state.test.js`
Implement all 14 unit test cases listed in design.md §12 under "state.test.js" using `node:test` `test()` and `assert` from `node:assert/strict`. Each test constructs a minimal state, dispatches one or more actions via `reduce`, and asserts expected state shape.
Satisfies: design.md §12.

### T-20 Write `tests/puzzles.test.js`
Implement all `checkAnswer` test cases listed in design.md §12 for all five puzzle types. Cover correct answers, incorrect answers, whitespace variants, and case variants.
Satisfies: design.md §12.

### T-21 Write `tests/hints.test.js`
Implement all 5 `nextHintFor` test cases listed in design.md §12. Test both the returned hint content and the state mutation from `consumeHint`.
Satisfies: design.md §12.

### T-22 Write `tests/timer.test.js`
Implement all 6 timer test cases listed in design.md §12. Supply explicit `now` timestamps to `timeRemainingMs` and `score` — no `Date.now()` in tests.
Satisfies: design.md §12.

### T-23 Write `tests/props/reachability.test.js`
1. Execute the full known-correct solution walkthrough as a fixed action array and assert `phase === "WIN"` and all 7 puzzle IDs in `solvedPuzzles`.
2. Run 500 random action sequences (using mulberry32 seed `0xDEADBEEF`) and assert no call to `reduce` throws.
Satisfies: design.md §12 property-based tests.

### T-24 Write `tests/props/invariants.test.js`
Run 1000 random action sequences (seed `0xC0FFEE`). After each action, assert all five invariants listed in design.md §12: inventory length 0–8, hintsUsed 0–3, moveCount non-decreasing, solvedPuzzles subset of known IDs, terminal phases only exit via RESTART.
Satisfies: design.md §12 property-based tests.

---

## Phase 7 — Verification

### T-25 Run automated tests
Execute `node --test tests/` from repo root. All tests must pass with zero failures and zero uncaught exceptions. Fix any failures before proceeding.
Satisfies: testing strategy; R-021 through R-032, R-033 through R-036, R-037.

### T-26 Run manual verification checklist
Serve the folder (e.g. `npx serve .` or Python's `python3 -m http.server 8080`) and step through every item in the manual checklist in `README.md` (reproduced from design.md §12). Confirm:
- Zero network requests in DevTools Network panel (R-061).
- Full playthrough from Foyer to WIN screen winnable (R-042).
- All hotspots reachable by Tab + Enter alone (R-050).
- Mute toggle works (R-058).
- Best-time saved to `localStorage` (R-047).
- Loss on timer expiry works (R-040, R-045).
- `prefers-reduced-motion` suppresses all animations (R-055).
- Layout correct at 375 px viewport width.
Satisfies: R-001, R-040, R-042, R-047, R-050, R-055, R-058, R-061, R-062.

### T-27 Final polish and README
Write `README.md`: project description, screenshot placeholder (ASCII art title), how to run (`open index.html` or serve), how to run tests (`node --test tests/`), manual test checklist (verbatim from design.md §12), licence note. Verify total uncompressed file size of `index.html` + `css/*` + `js/*` is under 2 MB (R-063). Remove any `console.log` debug statements left from development.
Satisfies: R-063; product.md success criteria.

---

## Task Summary Table

| Task | Phase | Key files | Requirements |
|------|-------|-----------|--------------|
| T-01 | Scaffold | (all files) | foundation |
| T-02 | Scaffold | index.html | R-001, R-056 |
| T-03 | Engine | rooms.js | R-005, R-011–013 |
| T-04 | Engine | puzzles.js | R-021–032 |
| T-05 | Engine | hints.js | R-033–036 |
| T-06 | Engine | timer.js | R-037, R-040–041 |
| T-07 | Engine | state.js | R-002–003, R-006, R-010, R-015–025, R-033, R-037, R-040, R-042–046 |
| T-08 | Persist | persistence.js | R-047–049 |
| T-09 | Audio | audio.js | R-057–060 |
| T-10 | UI | renderer.js | R-001, R-004, R-006, R-014, R-022, R-037–039 |
| T-11 | UI | renderer.js | R-022–025 |
| T-12 | UI | input.js | R-050 |
| T-13 | UI | modals.js | R-019, R-033, R-042, R-045, R-051, R-053 |
| T-14 | UI | main.js | R-001–002, R-037, R-040–041 |
| T-15 | CSS | game.css | R-054 |
| T-16 | CSS | rooms.css | R-055 |
| T-17 | CSS | a11y.css | R-050, R-054–056 |
| T-18 | Tests | helpers.js | (test infra) |
| T-19 | Tests | state.test.js | design §12 |
| T-20 | Tests | puzzles.test.js | design §12 |
| T-21 | Tests | hints.test.js | design §12 |
| T-22 | Tests | timer.test.js | design §12 |
| T-23 | Tests | props/reachability.test.js | design §12 |
| T-24 | Tests | props/invariants.test.js | design §12 |
| T-25 | Verify | — | all engine requirements |
| T-26 | Verify | — | R-001, R-040, R-042, R-047, R-050, R-055, R-058, R-061–062 |
| T-27 | Verify | README.md | R-063 |
