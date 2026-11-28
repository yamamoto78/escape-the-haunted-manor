// js/ui/renderer.js
// Reads game state and writes the DOM. Never mutates state.

import { ROOM_MAP, HOTSPOT_MAP, ITEM_MAP } from "../engine/rooms.js";
import { PUZZLE_MAP } from "../engine/puzzles.js";
import { formatTime, timeRemainingMs } from "../engine/timer.js";
import { openModal, closeModal } from "./modals.js";
import { loadBestTime } from "../persistence.js";

// Cached DOM references — set once in init()
let _els = {};
let _dispatch = null;

/**
 * Initialise renderer with DOM references and dispatch function.
 * Must be called before render().
 * @param {Function} dispatch
 */
export function init(dispatch) {
  _dispatch = dispatch;
  _els = {
    roomName:     document.querySelector(".room-name"),
    timer:        document.querySelector(".timer"),
    bestTime:     document.querySelector(".best-time"),
    hintBtn:      document.querySelector(".btn-hint"),
    muteBtn:      document.querySelector(".btn-mute"),
    moveCount:    document.querySelector(".move-count"),
    scene:        document.querySelector(".scene"),
    textPanel:    document.querySelector(".text-panel"),
    inventoryBar: document.querySelector(".inventory-bar"),
    gameContainer:document.querySelector(".game-container"),
  };
}

// ---------------------------------------------------------------------------
// Main render entry point
// ---------------------------------------------------------------------------

let _lastPhase = null;
let _timerAriaThrottle = 0;    // ms timestamp of last aria announcement
const ARIA_THROTTLE_MS = 5_000;

/**
 * Full render pass. Called after every state change.
 * @param {object} state
 */
export function render(state) {
  if (state.phase === "TITLE") {
    renderTitle();
    return;
  }

  if (state.phase === "WIN") {
    if (_lastPhase !== "WIN") renderWin(state);
    _lastPhase = "WIN";
    return;
  }

  if (state.phase === "LOSE") {
    if (_lastPhase !== "LOSE") renderLose(state);
    _lastPhase = "LOSE";
    return;
  }

  // PLAYING
  _lastPhase = "PLAYING";
  renderHUD(state);
  renderScene(state);
  renderTextPanel(state);
  renderInventory(state);
}

// ---------------------------------------------------------------------------
// Title screen
// ---------------------------------------------------------------------------

function renderTitle() {
  _els.scene.className = "scene scene-title";
  _els.scene.setAttribute("aria-label", "Title screen");
  _els.scene.innerHTML = `
    <div class="title-art">
      <div class="title-manor"></div>
      <div class="title-moon"></div>
      <div class="title-bats">
        <span class="bat bat-1">🦇</span>
        <span class="bat bat-2">🦇</span>
        <span class="bat bat-3">🦇</span>
      </div>
    </div>
  `;
  _els.textPanel.innerHTML = `
    <div class="title-panel">
      <h1 class="title-heading">Escape the<br>Haunted Manor</h1>
      <p class="title-sub">Halloween night. The door is locked.<br>You have until midnight.</p>
      <button class="btn-start btn-primary" id="btn-start">Begin</button>
      <p class="title-hint-note">3 hints available &middot; 15 minutes &middot; 6 puzzles</p>
    </div>
  `;
  _els.inventoryBar.innerHTML = "";

  document.getElementById("btn-start")?.addEventListener("click", () => {
    _dispatch({ type: "START_GAME", now: Date.now() });
  });

  // Show best time if any
  const best = loadBestTime();
  _els.bestTime.textContent = best ? `Best: ${best.score}pts` : "Best: —";
  if (best) {
    const bestEl = document.createElement("p");
    bestEl.className = "title-best";
    bestEl.textContent = `Best score: ${best.score} (${formatTime(best.timeRemainingMs)} left, ${best.moveCount} moves)`;
    _els.textPanel.querySelector(".title-panel").appendChild(bestEl);
  }
}

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------

function renderHUD(state) {
  const room = ROOM_MAP[state.currentRoom];
  _els.roomName.textContent = room?.name ?? "";

  const now = Date.now();
  const remaining = timeRemainingMs(state, now);
  const timeStr = formatTime(remaining);

  // Timer classes
  _els.timer.textContent = timeStr;
  _els.timer.classList.remove("timer--warning", "timer--critical");
  if (remaining <= 30_000) {
    _els.timer.classList.add("timer--critical");
    _els.timer.setAttribute("aria-live", "assertive");
  } else if (remaining <= 120_000) {
    _els.timer.classList.add("timer--warning");
    _els.timer.setAttribute("aria-live", "polite");
  } else {
    _els.timer.setAttribute("aria-live", "polite");
  }

  // Throttle aria-label updates
  if (now - _timerAriaThrottle > ARIA_THROTTLE_MS || remaining <= 10_000) {
    _els.timer.setAttribute("aria-label", `Time remaining: ${timeStr}`);
    _timerAriaThrottle = now;
  }

  // Best time
  const best = loadBestTime();
  _els.bestTime.textContent = best ? `Best: ${best.score}pts` : "Best: —";

  // Hint button
  const hintsLeft = 3 - state.hintsUsed;
  _els.hintBtn.textContent = `💡 Hint (${hintsLeft})`;
  _els.hintBtn.disabled = hintsLeft <= 0;
  _els.hintBtn.setAttribute("aria-label", `Use a hint. ${hintsLeft} remaining.`);

  // Move count
  _els.moveCount.textContent = `Moves: ${state.moveCount}`;
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

function renderScene(state) {
  const room = ROOM_MAP[state.currentRoom];
  if (!room) return;

  // Set scene class
  _els.scene.className = `scene scene-${state.currentRoom}`;
  _els.scene.setAttribute("aria-label", room.name);

  // Rebuild scene contents
  const frag = document.createDocumentFragment();

  // CSS art layers (decorative containers; actual art is in CSS)
  const artLayer = document.createElement("div");
  artLayer.className = "scene-art";
  artLayer.setAttribute("aria-hidden", "true");
  artLayer.innerHTML = sceneArtHTML(state.currentRoom, state);
  frag.appendChild(artLayer);

  // Hotspot buttons
  for (const hs of room.hotspots) {
    const btn = buildHotspotButton(hs, state);
    frag.appendChild(btn);
  }

  _els.scene.innerHTML = "";
  _els.scene.appendChild(frag);
}

function sceneArtHTML(roomId, state) {
  if (roomId === "foyer") {
    const keyTaken = state.solvedPuzzles.includes("foyer_coat_rack_key");
    return `
      <div class="stone-wall"></div>
      <div class="arch-left"></div>
      <div class="arch-right"></div>
      <div class="floor-boards"></div>
      <div class="lamp"><div class="lamp-glow"></div></div>
      <div class="portrait-frame">
        <div class="portrait-face"></div>
        <div class="portrait-nameplate">VII</div>
      </div>
      <div class="clock-body">
        <div class="clock-face">
          <div class="clock-hand clock-hand-hour"></div>
          <div class="clock-hand clock-hand-minute"></div>
          <div class="clock-hand clock-hand-broken"></div>
          <div class="clock-ornament">8</div>
        </div>
      </div>
      <div class="coat-rack ${keyTaken ? "rack-empty" : ""}">
        <div class="hook hook-1"></div>
        <div class="hook hook-2"></div>
        <div class="hook hook-3"></div>
        <div class="cloak cloak-1"></div>
        <div class="cloak cloak-2"></div>
      </div>
      <div class="front-door ${state.phase === "WIN" ? "door-open" : ""}">
        <div class="door-panel"></div>
        <div class="door-lock">
          <span class="door-digit">?</span>
          <span class="door-digit">?</span>
          <span class="door-digit">?</span>
          <span class="door-digit">?</span>
        </div>
      </div>
    `;
  }

  if (roomId === "library") {
    const caseOpen = state.solvedPuzzles.includes("library_glass_case");
    const passageOpen = state.solvedPuzzles.includes("library_bookcase_order");
    return `
      <div class="stone-wall lib-wall"></div>
      <div class="bookshelf shelf-back"></div>
      <div class="bookshelf shelf-left"></div>
      <div class="glass-case ${caseOpen ? "case-open" : "case-locked"}">
        <div class="case-glass"></div>
        <div class="case-scroll ${caseOpen ? "" : "hidden"}"></div>
      </div>
      <div class="writing-desk">
        <div class="desk-top"></div>
        <div class="desk-candle"></div>
      </div>
      <div class="bookcase-row ${passageOpen ? "bookcase-shifted" : ""}">
        <div class="book-spine sp-a">Almanac of Shadows</div>
        <div class="book-spine sp-b">Bestiary of the Damned</div>
        <div class="book-spine sp-c">Chronicles of Dusk</div>
        <div class="book-spine sp-d">Demonology Primer</div>
        <div class="book-spine sp-e">Echoes of the Abyss</div>
      </div>
      <div class="passage-gap ${passageOpen ? "visible" : ""}"></div>
    `;
  }

  if (roomId === "study") {
    const buffer = state.puzzleBuffer ?? [];
    const candleSolved = state.solvedPuzzles.includes("study_candle_sequence");
    const mirrorSolved = state.solvedPuzzles.includes("study_mirror_word");
    const candleLit = (n) => candleSolved || buffer.includes(String(n));

    return `
      <div class="stone-wall study-wall"></div>
      <div class="fireplace-arch">
        <div class="fireplace-interior"></div>
      </div>
      <div class="mantelpiece"></div>
      <div class="mirror-frame ${mirrorSolved ? "mirror--solved" : ""}">
        <div class="mirror-glass">
          <span class="mirror-text">TNEMTRAPED</span>
        </div>
        ${mirrorSolved ? '<div class="mirror-etching">39</div>' : ""}
      </div>
      <div class="candelabra-row">
        ${[1,2,3,4,5].map((n) => `
          <div class="candelabra ${candleLit(n) ? "lit" : ""}" data-candle="${n}">
            <div class="candle-stem"></div>
            <div class="candle-flame"></div>
          </div>
        `).join("")}
      </div>
      <div class="safe-body">
        <div class="safe-dial"></div>
        <div class="safe-handle"></div>
      </div>
    `;
  }

  return "";
}

function buildHotspotButton(hotspot, state) {
  const btn = document.createElement("button");
  btn.className = `hotspot ${hotspot.cssClass}`;
  btn.setAttribute("aria-label", hotspot.label);
  btn.dataset.hotspotId = hotspot.id;
  btn.type = "button";

  const isSolved = state.solvedPuzzles.includes(
    hotspot.interaction.puzzleId ?? ""
  );

  // Dim already-solved puzzle hotspots (but keep them interactive for re-read)
  if (isSolved && hotspot.interaction.type === "puzzle") {
    btn.classList.add("hotspot--solved");
  }

  // Visual label below the button
  const lbl = document.createElement("span");
  lbl.className = "hotspot-label";
  lbl.textContent = hotspot.label;
  lbl.setAttribute("aria-hidden", "true");
  btn.appendChild(lbl);

  // Candelabra buttons: each candle gets its own click (ADVANCE_CANDLE)
  if (hotspot.id === "study_candelabra" && state.activePuzzleId === "study_candle_sequence") {
    btn.addEventListener("click", () => {
      // The scene candle divs handle individual candle clicks
      // This button opens the puzzle if not already active
    });
  }

  btn.addEventListener("click", () => {
    _dispatch({ type: "CLICK_HOTSPOT", hotspotId: hotspot.id });
  });

  return btn;
}

// ---------------------------------------------------------------------------
// Text panel
// ---------------------------------------------------------------------------

function renderTextPanel(state) {
  if (state.activePuzzleId) {
    renderPuzzlePanel(state);
    return;
  }

  let html = "";

  if (state.lastMessage) {
    const cls = `message message--${state.lastMessage.type}`;
    html += `<p class="${cls}">${escHtml(state.lastMessage.text)}</p>`;
  }

  // Room description
  const room = ROOM_MAP[state.currentRoom];
  if (room && !state.lastMessage) {
    html += `<p class="room-desc">${escHtml(room.description)}</p>`;
  }

  _els.textPanel.innerHTML = html || `<p class="room-desc">${escHtml(room?.description ?? "")}</p>`;
}

function renderPuzzlePanel(state) {
  const puzzle = PUZZLE_MAP[state.activePuzzleId];
  if (!puzzle) return;

  const isCandleSeq = puzzle.id === "study_candle_sequence";
  const isBookSeq = puzzle.id === "library_bookcase_order";

  let inputHTML = "";

  if (puzzle.type === "digit_code") {
    inputHTML = `
      <input type="text" inputmode="numeric" maxlength="4" id="puzzle-input"
             aria-label="Enter 4-digit code" class="puzzle-input puzzle-input--code"
             autocomplete="off" spellcheck="false">
      <button type="button" class="btn-submit btn-primary" id="btn-puzzle-submit">Try It</button>
    `;
  } else if (puzzle.type === "word") {
    inputHTML = `
      <input type="text" id="puzzle-input"
             aria-label="Your answer" class="puzzle-input puzzle-input--word"
             autocomplete="off" spellcheck="false">
      <button type="button" class="btn-submit btn-primary" id="btn-puzzle-submit">Try It</button>
    `;
  } else if (isBookSeq) {
    const books = puzzle.books ?? [];
    const buffer = state.puzzleBuffer ?? [];
    const selLetters = new Set(buffer);
    inputHTML = `
      <div class="book-sequence" role="group" aria-label="Book ordering">
        ${books.map((b) => `
          <button type="button"
                  class="book-btn ${selLetters.has(b.letter) ? "book-btn--selected" : ""}"
                  data-letter="${b.letter}"
                  aria-pressed="${selLetters.has(b.letter)}"
                  aria-label="${b.title}">
            <span class="book-letter">${b.letter}</span>
            <span class="book-title">${b.title}</span>
          </button>
        `).join("")}
      </div>
      <p class="book-progress">Selected: ${buffer.join(" → ") || "none"}</p>
      <button type="button" class="btn-submit btn-primary" id="btn-puzzle-submit">Submit Order</button>
      <button type="button" class="btn-secondary" id="btn-book-reset">Reset</button>
    `;
  } else if (isCandleSeq) {
    // Candle puzzle: tell user to click the candles in the scene
    const buffer = state.puzzleBuffer ?? [];
    inputHTML = `
      <p class="puzzle-candle-note">Click the candles in the scene above in the correct order.</p>
      <div class="candle-sequence-btns" role="group" aria-label="Candle sequence">
        ${[1,2,3,4,5].map((n) => {
          const lit = buffer.includes(String(n));
          return `<button type="button"
                          class="candle-btn ${lit ? "candle-btn--lit" : ""}"
                          data-candle="${n}"
                          aria-label="Candle ${n}"
                          aria-pressed="${lit}">
                    ${n}
                  </button>`;
        }).join("")}
      </div>
      <p class="book-progress">Sequence so far: ${buffer.join(" → ") || "none"}</p>
    `;
  }

  _els.textPanel.innerHTML = `
    <div class="puzzle-panel" role="group" aria-labelledby="puzzle-heading">
      <h2 id="puzzle-heading" class="puzzle-title">${escHtml(puzzle.name)}</h2>
      <p class="puzzle-prompt">${escHtml(puzzle.prompt)}</p>
      ${inputHTML}
      <button type="button" class="btn-cancel btn-secondary" id="btn-puzzle-cancel">\u2190 Back</button>
      <p class="puzzle-feedback" aria-live="assertive" id="puzzle-feedback">
        ${state.lastMessage ? escHtml(state.lastMessage.text) : ""}
      </p>
    </div>
  `;

  // Wire up events
  const submitBtn = document.getElementById("btn-puzzle-submit");
  const cancelBtn = document.getElementById("btn-puzzle-cancel");
  const input = document.getElementById("puzzle-input");
  const feedbackEl = document.getElementById("puzzle-feedback");

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => _dispatch({ type: "CLOSE_PANEL" }));
  }

  if (submitBtn && input) {
    const submit = () => {
      _dispatch({ type: "SUBMIT_PUZZLE", puzzleId: puzzle.id, answer: input.value });
    };
    submitBtn.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submit();
    });
    input.focus();
  }

  if (isBookSeq) {
    const bookBtns = _els.textPanel.querySelectorAll(".book-btn");
    bookBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const letter = btn.dataset.letter;
        const buffer = state.puzzleBuffer ?? [];
        if (buffer.includes(letter)) return; // already selected — ignore double-clicks
        _dispatch({ type: "SELECT_BOOK", letter });
      });
    });
    const resetBtn = document.getElementById("btn-book-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => _dispatch({ type: "RESET_BOOK" }));
    }
    // Override submit to use buffer
    if (submitBtn) {
      submitBtn.replaceWith(submitBtn.cloneNode(true));
      const newSubmit = document.getElementById("btn-puzzle-submit");
      if (newSubmit) {
        newSubmit.addEventListener("click", () => {
          const buffer = state.puzzleBuffer ?? [];
          _dispatch({ type: "SUBMIT_PUZZLE", puzzleId: puzzle.id, answer: buffer.join(",") });
        });
      }
    }
  }

  if (isCandleSeq) {
    const candleBtns = _els.textPanel.querySelectorAll(".candle-btn");
    candleBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        _dispatch({ type: "ADVANCE_CANDLE", candleNum: Number(btn.dataset.candle) });
      });
    });
  }
}

// ---------------------------------------------------------------------------
// Inventory bar
// ---------------------------------------------------------------------------

function renderInventory(state) {
  const frag = document.createDocumentFragment();

  if (state.inventory.length === 0) {
    const empty = document.createElement("span");
    empty.className = "inventory-empty";
    empty.textContent = "— empty —";
    frag.appendChild(empty);
  } else {
    state.inventory.forEach((itemId) => {
      const item = ITEM_MAP[itemId];
      if (!item) return;
      const btn = document.createElement("button");
      btn.className = `inventory-item ${item.cssClass}`;
      btn.setAttribute("aria-label", item.name);
      btn.dataset.itemId = itemId;
      btn.type = "button";

      const icon = document.createElement("span");
      icon.className = "item-icon";
      icon.setAttribute("aria-hidden", "true");
      btn.appendChild(icon);

      const name = document.createElement("span");
      name.className = "item-name";
      name.textContent = item.name;
      btn.appendChild(name);

      btn.addEventListener("click", () => {
        _dispatch({ type: "INSPECT_ITEM", itemId });
      });

      frag.appendChild(btn);
    });
  }

  _els.inventoryBar.innerHTML = "";
  _els.inventoryBar.appendChild(frag);
}

// ---------------------------------------------------------------------------
// Win / Lose screens
// ---------------------------------------------------------------------------

function renderWin(state) {
  const timeStr = formatTime(state.finalTimeRemainingMs ?? 0);
  const best = loadBestTime();
  const isNewBest = best && best.score === state.finalScore;

  openModal({
    id: "win",
    title: "🎃 You Escaped!",
    bodyHTML: `
      <div class="win-ghost" aria-hidden="true"></div>
      <p class="win-flavour">You wrench open the front door and tumble into the cold night air.
      The manor looms behind you, silent at last.</p>
      <table class="result-table" aria-label="Game results">
        <tr><th>Time remaining</th><td>${timeStr}</td></tr>
        <tr><th>Moves</th><td>${state.finalMoveCount}</td></tr>
        <tr><th>Score</th><td>${state.finalScore}${isNewBest ? " 🏆 New Best!" : ""}</td></tr>
      </table>
    `,
    buttons: [{ label: "Play Again", id: "restart", primary: true }],
    onButton: () => _dispatch({ type: "RESTART" }),
  });
}

function renderLose(state) {
  openModal({
    id: "lose",
    title: "⚰️ Midnight Falls",
    bodyHTML: `
      <p class="lose-flavour">The clock strikes twelve. The candles gutter out one by one.
      A cold presence settles over the manor... and over you.</p>
      <p class="lose-moves">You made <strong>${state.moveCount}</strong> moves before the darkness took you.</p>
    `,
    buttons: [{ label: "Try Again", id: "restart", primary: true }],
    onButton: () => _dispatch({ type: "RESTART" }),
  });
}

// ---------------------------------------------------------------------------
// Item inspect
// ---------------------------------------------------------------------------

export function renderItemInspect(itemId, dispatch) {
  const item = ITEM_MAP[itemId];
  if (!item) return;
  openModal({
    id: "inspect",
    title: item.name,
    bodyHTML: `<p class="inspect-desc">${escHtml(item.description)}</p>`,
    buttons: [{ label: "Close", id: "close" }],
    onButton: () => dispatch({ type: "CLOSE_INSPECT" }),
  });
}

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

function escHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
