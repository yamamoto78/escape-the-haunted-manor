# Submission Checklist — Escape the Haunted Manor

**Hackathon:** Kiroween 2026  
**Category:** Costume Contest  
**Submission Deadline:** December 4, 2026, 2:00 PM PT

---

## Category & Bonuses

### Primary Category
- ✅ **Costume Contest**

### Bonus Prize Eligibility
- ⚠️ **Social Blitz** — Not planned for this submission. Can be attempted post-deadline if social media engagement targets are met.
- ⚠️ **Bonus Blog** — Can be written post-submission for published writeup (Medium, dev.to, personal blog).
- ✅ **Best Demo** — Automatic consideration when demo video is submitted.
- ❌ **Best Student** — No student status to claim; not eligible.
- ❌ **Best Startup** — No startup entity; not eligible.
- ❌ **Best Ghost of Kiroween Past** — No previous Kiroween participation; not eligible.

---

## Pre-Submission Checklist

### Application Code
- ✅ Game runs by opening `index.html` or serving the folder statically
- ✅ No dependencies (`npm install` not required)
- ✅ No build step (pure vanilla HTML/CSS/JS)
- ✅ All features working end-to-end
- ✅ All 6 puzzles solvable in correct order
- ✅ Timer counts down from 15 minutes
- ✅ Win condition triggers and displays final score
- ✅ Keyboard navigation works (Tab, Enter, Escape)
- ✅ Mute toggle functional
- ✅ Best-time persists in localStorage
- ✅ Zero network requests verified (DevTools Network panel)

### Testing & Validation
- ✅ All 53 unit + property-based tests pass
- ✅ Solution walkthrough (all 7 puzzles) reaches WIN state
- ✅ 1000+ random action sequences complete without crashes
- ✅ Game invariants hold (inventory size, hint budget, timer bounds)
- ✅ Syntax check: `node --check js/**/*.js` passes

### Documentation
- ✅ README.md — setup, gameplay, tech stack, testing
- ✅ LICENSE — MIT license, copyright year 2026
- ✅ DEMO-SCRIPT.md — shot-by-shot video script (~2:30 duration)
- ✅ SUBMISSION-CHECKLIST.md — this file
- ✅ KIRO-USAGE.md — how Kiro was used (for Devpost form)
- ✅ .gitignore — proper (node_modules, OS files, but NOT .kiro/)

### Kiro-Specific Requirements
- ✅ `.kiro/` directory at repo root with subdirectories:
  - ✅ `.kiro/steering/` — product.md, tech.md, structure.md
  - ✅ `.kiro/specs/haunted-manor/` — requirements.md, design.md, tasks.md
  - ✅ `.kiro/hooks/` — test-on-js-change.json (runs tests on file edit)
  - ✅ `.kiro/agents/` — manor-playtester.yaml (custom playtester agent)
- ✅ All `.kiro/` files committed to Git (not in .gitignore)

### Accessibility
- ✅ Full keyboard navigation (Tab, Enter, Escape)
- ✅ ARIA labels on all interactive elements
- ✅ WCAG AA colour contrast verified (≥4.5:1 body text, ≥3:1 large text)
- ✅ Focus management and modal focus trap
- ✅ `prefers-reduced-motion` respected (animations disabled)
- ✅ Tested on Chrome, Firefox, Safari, Edge

### Performance
- ✅ Total file size under 2 MB (actual: ~140 KB uncompressed)
- ✅ Loads and plays within 3 seconds on mid-range device
- ✅ Fully playable offline after first load
- ✅ No lazy loading needed; all assets embedded

---

## Submission Steps (Devpost)

### 1. Create Public GitHub Repository
- [ ] Create repo: `https://github.com/[your-username]/kiroween`
- [ ] Push all code (including `.kiro/` directory)
- [ ] Verify repo is public
- [ ] Add this README to the repo root

### 2. Deploy Game (GitHub Pages or Static Host)
- [ ] Enable GitHub Pages on the repo (Settings → Pages → Deploy from main branch)
- [ ] Confirm game runs at: `https://[your-username].github.io/kiroween/`
- [ ] Or upload to alternative static host (Netlify, Vercel, etc.)
- [ ] Test that the deployed game is fully playable in a browser

### 3. Record & Upload Demo Video
- [ ] Record demo following DEMO-SCRIPT.md (~2:30 duration)
- [ ] Edit video (intro, transitions, closing credits)
- [ ] Render as MP4 (1080p or higher)
- [ ] Upload to YouTube (public, unlisted, or private — link must be shareable)
- [ ] Copy YouTube URL for Devpost submission

### 4. Prepare Devpost Form
- [ ] Title: "Escape the Haunted Manor"
- [ ] Tagline: "A pure-vanilla escape room puzzle game built with Kiro CLI, zero dependencies, zero network calls."
- [ ] Inspiration: Mention Halloween theme, escape rooms, spooky atmosphere
- [ ] What it does: Describe the 15-minute puzzle game, 3 rooms, 6 puzzles, timer, scoring
- [ ] How we built it: See KIRO-USAGE.md (Kiro steering, specs, tests, custom agent)
- [ ] Challenges we ran into: Mention CSS art (no image files), procedural audio (no .wav files), architectural challenge of pure engine + DOM decoupling for testability
- [ ] Accomplishments we're proud of: 53 tests all passing, zero external dependencies, full accessibility, spooky atmosphere with pure CSS
- [ ] What we learned: Spec-driven development, custom Kiro agents for testing, property-based testing in pure JavaScript

### 5. Submission Links
- [ ] GitHub Repo: `https://github.com/[your-username]/kiroween`
- [ ] Game URL: `https://[your-username].github.io/kiroween/` (or deployed URL)
- [ ] Demo Video: `https://youtube.com/watch?v=[video-id]`
- [ ] Devpost Project: `https://devpost.com/software/[project-slug]`

---

## Post-Submission (Optional)

### Social Blitz (if pursuing)
- [ ] Post screenshots to Twitter/X with hashtag #Kiroween2026
- [ ] Cross-post to LinkedIn, Reddit r/gamedev
- [ ] Share on dev.to, Hacker News, indie game forums
- [ ] Target: 100+ social impressions by deadline

### Bonus Blog (if pursuing)
- [ ] Write medium-length post (~1000 words) on dev.to, Medium, or personal blog
- [ ] Topics: Kiro CLI workflow, spec-driven development, zero-dependency architecture, testing strategy
- [ ] Include screenshots, demo gif, or link to demo video
- [ ] Publish before deadline; share link in Devpost project page

---

## Final Validation (Day Before Deadline)

- [ ] All links working (GitHub, game URL, demo video)
- [ ] Game fully playable from cold start (no cache) in all 4 browsers
- [ ] No broken images, audio, or layout issues
- [ ] README visible and informative on GitHub
- [ ] LICENSE file present and shows MIT + 2026 copyright
- [ ] `.kiro/` directory present in repo with steering, specs, hooks, agents
- [ ] Devpost submission complete with all required fields
- [ ] Demo video duration under 3 minutes
- [ ] Proofreading: check for typos, dead links, missing details

---

## Notes

- **Eligibility:** Confirm all team members agree to Kiroween rules and have no conflicts of interest
- **IP:** All code and assets original; no copyrighted images or sounds used (all CSS art, procedural audio)
- **Code quality:** Ensure no console errors or warnings when played
- **Backup:** Keep local copy of all files; test final GitHub push several hours before deadline
