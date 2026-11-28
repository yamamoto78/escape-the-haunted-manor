# Escape the Haunted Manor

A browser-based interactive escape-room mystery game for Halloween night. Lock yourself in a creaking Victorian manor and solve six interconnected puzzles to escape before midnight strikes.

**Kiroween 2026 Hackathon Entry** | Category: Costume Contest

## Play the Game

### How to Run

**Option 1: Open directly** (fastest)
```bash
# Navigate to the game folder and open in your browser
open index.html
# or
firefox index.html
```

**Option 2: Serve statically** (recommended for testing)
```bash
cd /path/to/kiroween
python3 -m http.server 8000
# Then visit http://localhost:8000/
```

**Option 3: GitHub Pages**
Push to a public GitHub repo and enable GitHub Pages on the main branch.

### How to Play

#### The Setup
You wake up trapped inside a haunted manor on Halloween night. The front door is locked. You have **15 minutes** to solve six puzzles and escape before the clock strikes midnight.

#### The Rooms

**Foyer** — The entrance hall
- Examine the portrait, clock, and coat rack for clues
- Find the hidden brass key
- Solve the front door lock (4-digit code)
- *Puzzles: 2*

**Library** — Shelves of mysterious tomes
- Use the brass key to unlock a glass case
- Find the riddle scroll that reveals book order
- Arrange five books in the correct sequence
- *Puzzles: 2*

**Study** — A cold room with candelabra and mirror
- Read clues to light candles in the right sequence
- Reverse a mirror-written word to unlock a code
- Use both codes to open the iron safe
- *Puzzles: 2*

#### How to Interact

1. **Click hotspots** in each room to examine objects, pick up items, or start puzzles
2. **Manage your inventory** (max 8 items) — click inventory items to inspect or use them on hotspots
3. **Solve puzzles** using clues from the environment (all clues are visible in-room; no external hints)
4. **Use hints wisely** — you have 3 hints total; each one reveals the next step toward a solution
5. **Watch the timer** — it turns amber at 2 minutes left, red and pulsing at 30 seconds

#### Win Condition
Solve all six puzzles in the correct order. The final puzzle (iron safe) unlocks the front door and wins the game. Your score is based on time remaining and moves taken.

#### Keyboard Navigation
- **Tab** — move focus between hotspots and buttons
- **Enter / Space** — activate focused element
- **Escape** — pause the game

## Technical Details

### Stack
- **100% vanilla HTML, CSS, JavaScript** — no frameworks, no dependencies, no build step
- **ES2022 modules** — runs natively in all modern browsers
- **Web Audio API** — all sounds procedurally generated (no audio files)
- **CSS art only** — all graphics drawn with gradients, shadows, and animations (no images)

### Key Features

✓ **Zero External Assets**  
No network calls, no CDN fonts, no images. The game runs fully offline after the first load.

✓ **Pure Game Logic**  
Engine code is decoupled from DOM so it's unit-testable in Node.js without a browser.

✓ **Accessibility**  
- Full keyboard navigation
- ARIA labels and live regions
- Focus management and modal traps
- WCAG AA colour contrast verified
- Respects `prefers-reduced-motion` for animations

✓ **Spooky Atmosphere**  
- Fog and flame animations
- Creaking, clicking, and warning sounds (mutable)
- Gothic serif fonts and candlelight palette
- Second-person narrative prose

## Development & Testing

### Run Tests

```bash
# Run all unit and property-based tests
node --test tests/state.test.js tests/puzzles.test.js tests/hints.test.js tests/timer.test.js tests/props/reachability.test.js tests/props/invariants.test.js
```

**Test Coverage:**
- 53 tests total (unit tests for state, puzzles, hints, timer, plus property-based tests)
- Tests verify: reducer correctness, puzzle solutions, hint selection, timer arithmetic, game invariants, and crash-safety under random input
- Property-based tests: solution walkthrough (all 7 puzzles solvable), 1000+ random action sequences (no crashes), inventory uniqueness, state machine invariants

### File Structure

```
index.html                 # Single-page entry point
css/
  game.css                 # Layout, HUD, inventory, panels
  rooms.css                # Room scenes, CSS art, animations
  a11y.css                 # Accessibility, focus rings
js/
  main.js                  # Dispatch loop and timer
  persistence.js           # localStorage (best-time record)
  engine/
    state.js               # Reducer and action creators
    puzzles.js             # Puzzle definitions and check functions
    rooms.js               # Room/hotspot/item data
    hints.js               # Hint bank and selection
    timer.js               # Time and score calculations
    audio.js               # Web Audio procedural sounds
  ui/
    renderer.js            # DOM rendering from state
    input.js               # Keyboard and pointer events
    modals.js              # Modal dialogs and focus trap
tests/
  helpers.js               # Test utilities (PRNG, action generators)
  state.test.js            # Reducer unit tests
  puzzles.test.js          # Puzzle checking tests
  hints.test.js            # Hint system tests
  timer.test.js            # Timer and score tests
  props/
    reachability.test.js   # Solution walkthrough + crash-safety
    invariants.test.js     # Game logic invariants
```

### Puzzle Solutions (for testing/debugging)

| Room | Puzzle | Solution | Clue Source |
|------|--------|----------|------------|
| Foyer | Brass Key | Pick up from coat rack | Plaster inscription: "Look among the hanging cloaks" |
| Foyer | Front Door (4-digit) | 7483 | Portrait nameplate (7), Clock hands (4,8), Coat rack hooks (3) |
| Library | Glass Case | Use brass key | Locked by default |
| Library | Bookcase Order | B,E,A,C,D | Riddle scroll: "first beast, then echo, then shadow, then chronicle, then primer" |
| Study | Candle Sequence | 1,3,5,2,4 | Writing desk note (clock showed 10:35, light as: 1, 3, 5, chime marks 2, 4) |
| Study | Mirror Word | DEPARTMENT | Mirror surface shows reversed: "TNEMTRAPED" |
| Study | Safe Combination | 3917 | Mirror digits (39) + scroll reverse (17) |

## Built with Kiro

This game was developed using **Kiro CLI v3** with a spec-driven workflow:

### Specification-Driven Development
- **Product steering** — vision, audience, success criteria
- **Tech steering** — stack constraints, coding conventions, file layout
- **Detailed requirements** — 64 EARS-style requirements covering gameplay, accessibility, performance
- **Design doc** — full architecture, state machine, puzzle definitions, test strategy
- **Task breakdown** — 27 phased implementation tasks with cross-references

### Kiro Hooks
An automated hook runs the full test suite (`node --test`) whenever a JS file is edited, surfacing failures immediately.

### Custom Agent
The `manor-playtester` agent runs automated playtests: solution walkthrough verification, property-based invariant checks, and puzzle reachability analysis.

### Result
Pure engine logic decoupled from DOM, fully unit-testable in Node without a browser. 53 tests covering reducer, puzzles, hints, timer, and 1000+ property-based invariant checks — all passing.

## Browser Compatibility

**Tested & Working:** Chrome 120+, Firefox 121+, Safari 17+, Edge 120+

**Baseline Requirements:**
- ES2022 module support
- CSS Grid and Flexbox
- Web Audio API (gracefully degrades to silent mode if unavailable)
- `prefers-reduced-motion` media query support

## License

MIT License — see LICENSE file.

## Credits

Built for Kiroween 2026 Hackathon, Costume Contest category.

Developed with Kiro CLI, emphasizing spec-driven development, accessibility, and zero-dependency architecture.
