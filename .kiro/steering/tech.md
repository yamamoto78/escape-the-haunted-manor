# Tech Steering — Escape the Haunted Manor

## Stack

Pure, dependency-free, single-page web app:

- **HTML5** — one document, `index.html`, at the repo root.
- **CSS3** — styles in a single `css/game.css`, plus `css/a11y.css` and `css/rooms.css`. No preprocessors, no frameworks, no utility libraries.
- **JavaScript (ES2022)** — plain modules, no bundler, no transpilation. Runs natively in any modern browser.
- **Audio** — Web Audio API, all sounds generated procedurally at runtime (oscillators, noise buffers, envelopes). No audio files.
- **Graphics** — CSS art only: gradients, box-shadows, `clip-path`, pseudo-elements, and keyframe animations. No raster images, no SVG sprite files, no icon fonts.
- **Fonts** — system font stacks only (`ui-serif`, `ui-monospace`, etc.). No `@font-face`, no CDN fonts.

## Zero-Network Rule

The game must make **no network requests at runtime**. There is no `fetch`, no `<img src="http...">`, no remote `<link>`, no analytics. After the browser has loaded `index.html`, `css/*`, and `js/*` from disk, the game is fully playable with the network cable unplugged. (This also makes GitHub Pages hosting trivial and offline-capable via "Save Page As".)

## File Layout

```
kiroween/
├── index.html          # single page, loads CSS and JS via <link>/<script type="module">
├── css/
│   ├── game.css        # layout, panels, inventory, HUD
│   ├── rooms.css       # per-room scene art and hotspot positioning
│   └── a11y.css        # focus rings, reduced-motion media query overrides
├── js/
│   ├── main.js         # entry point: boots the engine, wires DOM
│   ├── engine/
│   │   ├── state.js     # pure game-state module (see structure.md)
│   │   ├── puzzles.js   # puzzle definitions and check functions (pure)
│   │   ├── rooms.js     # room/hotspot definitions (pure data)
│   │   ├── hints.js     # hint text and next-step resolution (pure)
│   │   ├── timer.js     # countdown clock (pure logic + DOM display)
│   │   └── audio.js     # WebAudio sound engine, procedural only
│   ├── ui/
│   │   ├── renderer.js  # draws rooms, hotspots, text, inventory
│   │   ├── input.js     # keyboard nav, focus management
│   │   └── modals.js    # win/lose screens, inspect views
│   └── persistence.js   # localStorage save/load, best time
├── tests/
│   ├── state.test.js
│   ├── puzzles.test.js
│   ├── hints.test.js
│   ├── timer.test.js
│   └── props/          # property-based tests
│       ├── reachability.test.js
│       └── invariants.test.js
├── .kiro/               # steering + specs (this directory)
├── README.md
└── LICENSE
```

Every file under `js/engine/` must import nothing from `js/ui/` or touch `document`/`window`. This is the boundary that makes the engine unit-testable in Node (see Testing below).

## Coding Conventions

- **Modules:** ES modules (`export`/`import`), one primary export per engine file. No globals on `window` except a single `window.__MANOR_DEBUG__` hook (dev aid, stripped of secrets).
- **Style:** 2-space indent, semicolons, double quotes, `const` > `let` > never `var`. Functions ≤ 60 lines where reasonable.
- **Naming:** `camelCase` for functions/variables, `PascalCase` for nothing (no classes needed for engine, use factory functions), `SCREAMING_SNAKE_CASE` for module-level constants like `PUZZLE_IDS`.
- **State:** all game state flows through the engine's reducer (see structure.md). UI code never mutates state directly; it dispatches actions and re-renders.
- **Event handling:** `addEventListener` only, no inline `onclick` in HTML.
- **Accessibility in markup:** hotspots are `<button>` elements with `aria-label`s; modals use `role="dialog"` + `aria-modal`; timer status is `aria-live="polite"` (updates throttled to once per 30 seconds to avoid screen-reader spam).

## Testing Approach

- **Framework:** Node's built-in `node:test` runner (zero external dependencies, ships with Node ≥ 18).
- **Run:** `node --test tests/` from the repo root.
- **Unit tests:** one test file per engine module, covering reducer transitions, puzzle check functions, hint ordering, timer edge cases.
- **Property-based tests:** lightweight, hand-rolled (no `fast-check` dependency) — use `node:test` loops with a seeded PRNG (a small mulberry32 implementation inside `tests/helpers.js`) to generate random action sequences and assert invariants.
- **DOM/UI testing is manual** — a checklist in `README.md` walks a human through each room, puzzle, win, and lose path. (No jsdom dependency; we keep zero deps.)

## Browser Compatibility Targets

Primary (full experience, tested): latest Chrome, Firefox, Edge, Safari 15+.

Baseline required to pass verification: the game loads, is winnable by keyboard alone, timer counts down, best time persists, and audio (if enabled) plays without error, on the four primary browsers' latest stable versions.

Graceful degradation (not required, but don't break):
- Browsers without `prefers-reduced-motion` support: animations simply run.
- Browsers without `:focus-visible`: standard `:focus` styles apply.
- Browsers without WebAudio: the mute toggle still works, game is fully playable silent, no exceptions thrown.

## Version Control / Deployment

- Git, main branch only (single-developer scope), no CI (zero-deps means `node --test` runs anywhere).
- Deploy: push to a GitHub repo, enable GitHub Pages on the root. No build step, no Actions needed.
