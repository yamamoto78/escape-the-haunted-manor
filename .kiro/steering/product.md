# Product Steering — Escape the Haunted Manor

## Vision

"Escape the Haunted Manor" is a self-contained, browser-based escape-room mystery game set on Halloween night. The player wakes up locked inside a creaking Victorian manor and must solve a chain of puzzles across three atmospheric rooms to unlock the front door and escape before the clock strikes midnight.

The game exists entirely within a single HTML file ecosystem — no server, no login, no data collection. Opening `index.html` is all it takes to play.

## Audience

- Primary: casual puzzle enthusiasts aged 16–45 who enjoy atmospheric, story-driven games.
- Secondary: developers and hobbyists curious about what a pure-web, zero-dependency game can look like.
- Tertiary: Kiroween hackathon judges evaluating creative and technical use of Kiro AI assistance.

## Experience Goals

1. **Atmosphere first.** Every element — room descriptions, puzzle flavour text, ambient sound, CSS animation — reinforces the feeling of being trapped in a dark, creaking manor on Halloween night. Players should feel mild dread and mounting tension, never frustration from unfair puzzles.

2. **Satisfying puzzle chain.** Each puzzle discovery should feel like a genuine "aha" moment. Clues are always visible in-world (not hidden in menus); the hint system exists as a safety net, not a crutch.

3. **Completable in one sitting.** The 15-minute timer and six puzzles are calibrated so a player who reads clues carefully can win with time to spare on a first attempt. Speedrunners can aim for sub-5-minute best times.

4. **Zero friction to start.** No tutorial screen, no account, no installation. The player lands in the Foyer and immediately understands: explore, click things, solve puzzles, escape.

5. **Replayable.** A score (time remaining + moves used) and a best-time record kept in `localStorage` give completionists a reason to replay.

## Tone

Gothic, spooky, and theatrical — think Victorian ghost story, not gory horror. The prose is in second person ("You notice…", "The candle flickers…"). Descriptions are vivid but concise; every sentence either advances atmosphere or conveys actionable information. Puzzle flavour text may be gently witty; nothing is mean-spirited or genuinely frightening.

The UI mirrors the tone: dark stone and candlelight palette, subtle CSS fog and flame animations, a serif display font for headings (from the system font stack), and a monospace font for in-world text like diary entries and inscriptions.

## Success Criteria

- A player who has never seen the game can open `index.html` on any modern browser, complete all six puzzles, and reach the win screen without reading external documentation.
- The game loads and runs fully offline after first open (no network calls at runtime).
- All interactive elements are reachable by keyboard alone.
- The experience is visually polished enough that judges remark on the CSS art, not on the lack of images.
