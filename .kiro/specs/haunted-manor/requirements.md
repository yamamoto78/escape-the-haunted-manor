# Requirements — Escape the Haunted Manor

Notation: EARS-style (WHEN … THE SYSTEM SHALL …). Requirements are numbered R-001 onwards. Each carries a category tag.

---

## 1. Game Startup

**R-001 [STARTUP]**
WHEN the player opens `index.html` in a supported browser, THE SYSTEM SHALL display the Foyer room scene, the HUD, and the inventory bar within 1 second without making any network requests.

**R-002 [STARTUP]**
WHEN the game initialises, THE SYSTEM SHALL start a 15-minute (900-second) countdown timer and begin tracking move count at zero.

**R-003 [STARTUP]**
WHEN the game initialises, THE SYSTEM SHALL set the player's inventory to empty and mark all six puzzles as unsolved.

**R-004 [STARTUP]**
WHEN a previous best time exists in `localStorage`, THE SYSTEM SHALL display it in the HUD alongside the current timer.

---

## 2. Rooms and Navigation

**R-005 [NAVIGATION]**
WHEN the game is in PLAYING state, THE SYSTEM SHALL provide exactly three rooms: Foyer, Library, and Study.

**R-006 [NAVIGATION]**
WHEN the player activates a room-exit hotspot, THE SYSTEM SHALL transition to the target room, render its scene and hotspots, increment the move counter by 1, and announce the new room name to assistive technology via an `aria-live` region.

**R-007 [NAVIGATION]**
WHEN the player is in the Foyer, THE SYSTEM SHALL allow navigation to the Library only.

**R-008 [NAVIGATION]**
WHEN the player is in the Library, THE SYSTEM SHALL allow navigation to the Foyer and to the Study.

**R-009 [NAVIGATION]**
WHEN the player is in the Study, THE SYSTEM SHALL allow navigation to the Library only.

**R-010 [NAVIGATION]**
WHEN the player is in the Library AND puzzle `library_bookcase_order` is not yet solved, THE SYSTEM SHALL block the exit to the Study with a locked door message: "A heavy bookcase blocks the passage — perhaps the books must be arranged correctly."

---

## 3. Rooms — Scene and Hotspot Content

**R-011 [CONTENT]**
WHEN the Foyer is rendered, THE SYSTEM SHALL present the following hotspots: Dusty Portrait, Grandfather Clock, Coat Rack (holds a hidden brass key), Front Door (locked, final exit), and Exit to Library.

**R-012 [CONTENT]**
WHEN the Library is rendered, THE SYSTEM SHALL present the following hotspots: Bookcase (puzzle: order five books), Locked Glass Case (requires brass key), Writing Desk (holds a folded note with candle-sequence clue), and Exit to Foyer.

**R-013 [CONTENT]**
WHEN the Study is rendered, THE SYSTEM SHALL present the following hotspots: Five Candelabra (puzzle: light in correct sequence), Cracked Mirror (puzzle: reverse the word inscription), Iron Safe (combination lock, final Study puzzle), and Exit to Library.

**R-014 [CONTENT]**
WHEN the player examines any hotspot, THE SYSTEM SHALL display a flavour-text description of at least 20 and at most 120 words in the text panel without navigating away from the current room.

---

## 4. Inventory

**R-015 [INVENTORY]**
WHEN the player activates a "pick up" hotspot interaction, THE SYSTEM SHALL add the item to the player's inventory, remove the item from the room scene, increment the move counter by 1, and display the item in the inventory bar.

**R-016 [INVENTORY]**
WHEN the player selects an item in the inventory bar and then activates a compatible hotspot, THE SYSTEM SHALL trigger the USE_ITEM interaction for that combination.

**R-017 [INVENTORY]**
WHEN the player selects an item in the inventory bar and then activates an incompatible hotspot, THE SYSTEM SHALL display the message "That doesn't seem to work here." and not increment the move counter.

**R-018 [INVENTORY]**
WHEN an item is used and consumed by a puzzle, THE SYSTEM SHALL move it from the inventory to the used-items set and remove it from the inventory bar display.

**R-019 [INVENTORY]**
WHEN the player inspects an inventory item, THE SYSTEM SHALL display the item's name and description in a modal overlay with a close button.

**R-020 [INVENTORY]**
THE SYSTEM SHALL support a maximum inventory size of 8 items. WHEN the inventory is full and the player attempts to pick up an item, THE SYSTEM SHALL display the message "Your pockets are full." and not add the item.

---

## 5. Puzzles — General

**R-021 [PUZZLE]**
THE SYSTEM SHALL contain exactly six puzzles distributed across three rooms: two in the Foyer, two in the Library, two in the Study.

**R-022 [PUZZLE]**
WHEN a puzzle hotspot is activated, THE SYSTEM SHALL display the puzzle UI (input field or interactive element) in the text/action panel.

**R-023 [PUZZLE]**
WHEN the player submits an incorrect answer to any puzzle, THE SYSTEM SHALL display a flavour-text rejection message, increment the move counter by 1, and leave the puzzle open for reattempt.

**R-024 [PUZZLE]**
WHEN the player submits a correct answer to any puzzle, THE SYSTEM SHALL mark the puzzle solved, trigger the puzzle's success action (unlock a hotspot, reveal an item, or open an exit), display a flavour-text success message, and increment the move counter by 1.

**R-025 [PUZZLE]**
WHEN a puzzle is solved, THE SYSTEM SHALL prevent it from being re-entered; activating its hotspot SHALL show the already-solved flavour text instead.

---

## 6. Puzzles — Specific Definitions

**R-026 [PUZZLE-FOYER-1] Brass Key Hunt**
WHEN the player examines the Coat Rack, THE SYSTEM SHALL reveal the brass key item which the player can pick up. This is a pick-up interaction, not a code puzzle. Clue: a scratched inscription on the wall reads "Look among the hanging cloaks."

**R-027 [PUZZLE-FOYER-2] Portrait Code Lock**
WHEN the player examines the Front Door, THE SYSTEM SHALL present a 4-digit combination lock. The solution is `7-4-8-3`. Clues are distributed across the room: the portrait nameplate reads "VII"; the grandfather clock face shows a cracked IV hand pointing at VIII; the coat rack has 3 visible hooks. The player must enter the digits in order: portrait digit (7), clock digit (4 converted from Roman numerals of "IV"), candle hooks (8, from the clock face VIII), and finally hooks count (3). Rejection message: "The lock rattles but holds firm."

**R-028 [PUZZLE-LIBRARY-1] Locked Glass Case**
WHEN the player uses the brass key on the Locked Glass Case, THE SYSTEM SHALL unlock it, consume the brass key, and reveal the item Riddle Scroll inside. The scroll bears the rhyme used to solve the bookcase puzzle. Flavour text: "The key turns with a satisfying click. Inside, a rolled parchment waits."

**R-029 [PUZZLE-LIBRARY-2] Bookcase Order**
WHEN the player has the Riddle Scroll in inventory AND activates the Bookcase hotspot, THE SYSTEM SHALL present five books that can be arranged by clicking them in order. The five books are: "Almanac of Shadows" (A), "Bestiary of the Damned" (B), "Chronicles of Dusk" (C), "Demonology Primer" (D), "Echoes of the Abyss" (E). The riddle on the scroll reads: "First comes the beast, then the echo, then the shadow, then the chronicle, then the primer." Correct order: B, E, A, C, D (spell BEACH reversed — HCAEB — is a red herring; the solution is literal: Bestiary, Echoes, Almanac, Chronicles, Demonology). Solving unlocks the passage to the Study. Rejection message: "The bookcase shudders but does not move."

**R-030 [PUZZLE-STUDY-1] Candle Sequence**
WHEN the player enters the Study, THE SYSTEM SHALL present five candelabra (numbered 1–5 left to right). A note found on the Writing Desk in the Library (available after R-029 is solved) reads: "Light the candles as the clock read: first the hour, then the minute tens, then the minute units, then the second hour-stroke, then the last." The grandfather clock in the Foyer showed 10:35. So: candle 1 (hour "1"), candle 0 is not a candle — clue text clarifies "ignore zero; skip to the next digit", so the sequence becomes 1, 3, 5, then the clock has a second chime mark at 2 and an ornamental "7" on its base. Full sequence: 1, 3, 5, 2, 4. Each click lights (or extinguishes) a candle; the player must light them in the exact sequence 1→3→5→2→4 without lighting any wrong candle. A wrong candle extinguishes all and resets. Solving reveals a compartment containing the Study Key. Rejection message: "A cold draught snuffs all the candles. Try again."

**R-031 [PUZZLE-STUDY-2] Mirror Word**
WHEN the player examines the Cracked Mirror, THE SYSTEM SHALL show a word written in reverse on the mirror surface: "TNEMTRAPED" (which is "DEPARTMENT" reversed). The puzzle prompt reads: "The mirror never lies — it only reverses. What word do you see truly?" The player must type the unreversed word. Accepted answer (case-insensitive, trimmed): `DEPARTMENT`. Solving etches a 2-digit number "39" onto the mirror frame (part of the iron safe code). Rejection message: "Your reflection smirks. That is not the answer."

**R-032 [PUZZLE-FOYER-CHAIN] Front Door Final Lock**
Requirement R-027 covers the front door puzzle. The solution digits `7483` are assembled from clues spanning the entire Foyer. The door can only be attempted WHEN the player is in the Foyer AND has solved all five preceding puzzles (R-026 through R-031), enforced by a `lockedUntil` guard on the Front Door hotspot listing `["library_glass_case", "library_bookcase_order", "study_candle_sequence", "study_mirror_word"]` as prerequisites. If prerequisites are unmet, activating the Front Door hotspot shows: "The door won't budge. You feel unready — there is more to discover."

---

## 7. Hint System

**R-033 [HINTS]**
THE SYSTEM SHALL provide exactly 3 hints per game session. WHEN the player activates the Hint button AND hintsUsed < 3, THE SYSTEM SHALL display the next relevant hint in a modal and increment hintsUsed by 1.

**R-034 [HINTS]**
WHEN hintsUsed equals 3, THE SYSTEM SHALL disable the Hint button and display the label "No hints remaining."

**R-035 [HINTS]**
WHEN a hint is displayed, THE SYSTEM SHALL select the hint for the earliest unsolved puzzle in room order (Foyer → Library → Study), preferring the current room. WHEN multiple hints exist for the same puzzle, THE SYSTEM SHALL reveal them in order (hint 1 before hint 2).

**R-036 [HINTS]**
THE SYSTEM SHALL provide the following 3 specific hint texts (one per use, in this order of relevance):

- Hint 1 (Foyer-focused): "Three things in this very room tell you the numbers. Look at the portrait nameplate, count the hooks on the coat rack, and study the hands of the clock."
- Hint 2 (Library-focused): "The scroll in the glass case speaks plainly — it names each book by creature or subject. The passage to the Study will not open until every book is in its ordained place."
- Hint 3 (Study-focused): "The clock in the Foyer told you the time. The mirror tells you a word. Together they give you the safe's combination: the word's letter-count and the clock's minute-hand digit."

---

## 8. Timer

**R-037 [TIMER]**
WHEN the game is in PLAYING state, THE SYSTEM SHALL decrement the visible timer display every second, calculated as `timerStartedAt + 900_000 − Date.now()`.

**R-038 [TIMER]**
WHEN time remaining falls below 120 seconds (2 minutes), THE SYSTEM SHALL apply the `.timer--warning` CSS class to the timer element (amber colour).

**R-039 [TIMER]**
WHEN time remaining falls below 30 seconds, THE SYSTEM SHALL replace `.timer--warning` with `.timer--critical` (red colour, pulsing animation).

**R-040 [TIMER]**
WHEN time remaining reaches 0 AND the player has not solved all required puzzles, THE SYSTEM SHALL transition to LOSE state and display the lose screen.

**R-041 [TIMER]**
THE SYSTEM SHALL throttle `aria-live` timer announcements to once every 30 seconds during normal play, and to every 1 second when time remaining ≤ 10 seconds, using `aria-live="assertive"` for the final 10-second window.

---

## 9. Win and Lose Screens

**R-042 [WIN]**
WHEN the player solves the Front Door puzzle (R-027) with all prerequisites met, THE SYSTEM SHALL transition to WIN state and display a win screen containing: a congratulatory message in second person, time remaining formatted as MM:SS, move count, calculated score `(timeRemainingSeconds × 10) − (moveCount × 5)` floored at 0, and a "Play Again" button.

**R-043 [WIN]**
WHEN the win screen is displayed AND the player's score exceeds the stored best time (or no best time exists), THE SYSTEM SHALL update the best-time record in `localStorage` and display "New Best!" next to the time.

**R-044 [WIN]**
WHEN the player activates "Play Again" on the win screen, THE SYSTEM SHALL reset all state to initial PLAYING values and restart the timer.

**R-045 [LOSE]**
WHEN the game transitions to LOSE state, THE SYSTEM SHALL display a lose screen with a dramatic flavour message, the move count reached, and a "Try Again" button.

**R-046 [LOSE]**
WHEN the player activates "Try Again" on the lose screen, THE SYSTEM SHALL reset all state to initial PLAYING values and restart the timer.

---

## 10. Persistence

**R-047 [PERSISTENCE]**
THE SYSTEM SHALL store the best-time record in `localStorage` under the key `"haunted-manor:bestTime"` as a JSON object `{ timeRemainingMs: number, moveCount: number, score: number, achievedAt: ISO8601string }`.

**R-048 [PERSISTENCE]**
THE SYSTEM SHALL make no network requests for persistence or any other purpose; all storage is local.

**R-049 [PERSISTENCE]**
WHEN `localStorage` is unavailable (e.g. private-browsing mode throws on write), THE SYSTEM SHALL catch the exception silently and continue without persistence; no error shall surface to the player.

---

## 11. Accessibility

**R-050 [A11Y]**
THE SYSTEM SHALL make every interactive element (hotspots, inventory items, puzzle inputs, hint button, navigation buttons, win/lose action buttons) reachable and activatable using the Tab key and Enter/Space keys alone.

**R-051 [A11Y]**
WHEN a modal overlay is open (inspect, hint, win, lose), THE SYSTEM SHALL trap keyboard focus within the modal and restore focus to the triggering element when the modal is closed.

**R-052 [A11Y]**
THE SYSTEM SHALL give every hotspot button an `aria-label` that matches its display label (e.g. `aria-label="Dusty Portrait"`).

**R-053 [A11Y]**
THE SYSTEM SHALL give every modal `role="dialog"` and `aria-modal="true"` and set `aria-labelledby` to the modal's heading element.

**R-054 [A11Y]**
THE SYSTEM SHALL maintain a minimum text contrast ratio of 4.5:1 (WCAG AA) for all body text and 3:1 for large headings (≥ 24 px or ≥ 18 px bold) against their backgrounds.

**R-055 [A11Y]**
WHEN the user's OS or browser has `prefers-reduced-motion: reduce` set, THE SYSTEM SHALL disable all CSS keyframe animations and transitions with durations > 0.1 s.

**R-056 [A11Y]**
THE SYSTEM SHALL include a visually-hidden skip link as the first focusable element: "Skip to game" targeting the main `.game-container` element.

---

## 12. Sound

**R-057 [SOUND]**
THE SYSTEM SHALL generate all sounds using the Web Audio API with no audio files. Sounds SHALL be created on demand using oscillators, noise buffers, and gain envelopes.

**R-058 [SOUND]**
THE SYSTEM SHALL provide a mute toggle button in the HUD. WHEN the player activates the mute toggle, THE SYSTEM SHALL suspend (`AudioContext.suspend()`) or resume (`AudioContext.resume()`) the audio context and update the button label to "🔇 Muted" or "🔊 Sound On" accordingly.

**R-059 [SOUND]**
THE SYSTEM SHALL play the following distinct procedural sounds: `creak` (low-frequency filtered noise burst on room entry), `click` (short sine-wave tap on hotspot interaction), `success` (ascending three-note arpeggio on puzzle solve), `fail` (descending two-note tone on wrong answer), `tick` (quiet metronome click every 60 seconds), `warning` (repeating low drone when timer < 30 s), and `win` (a five-note ascending fanfare).

**R-060 [SOUND]**
WHEN the browser does not support the Web Audio API, THE SYSTEM SHALL catch the instantiation error, disable all sound functions silently, and ensure the mute toggle remains present but shows "No Audio" in a disabled state.

---

## 13. Performance and Offline

**R-061 [PERF]**
THE SYSTEM SHALL make zero network requests at any point during runtime (verified by opening DevTools Network panel during gameplay).

**R-062 [PERF]**
THE SYSTEM SHALL load and reach a playable state (Foyer rendered, timer running, hotspots interactive) within 3 seconds on a mid-range device over a local file system.

**R-063 [PERF]**
THE SYSTEM SHALL not exceed 2 MB total uncompressed file size across all files (`index.html` + `css/*` + `js/*` combined).

**R-064 [PERF]**
WHEN the player has previously opened `index.html` from a local directory, THE SYSTEM SHALL be fully playable on a subsequent open with no network connection (all assets local, no service worker required).
