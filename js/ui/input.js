// js/ui/input.js
// Keyboard and pointer input wiring.
// Delegates events to hotspot buttons, inventory items, HUD buttons, and
// individual candelabra candles in the scene.

import { play, resumeContext, isMuted, setMuted, isNoAudio } from "../engine/audio.js";

let _dispatch = null;
let _selectedItemId = null; // currently selected inventory item (for USE_ITEM)

/**
 * Mount all input listeners.
 * @param {Function} dispatch
 */
export function mount(dispatch) {
  _dispatch = dispatch;

  // Global pointer/keydown — unlock audio on first gesture
  document.addEventListener("pointerdown", unlockAudio, { once: false });
  document.addEventListener("keydown", unlockAudio, { once: false });

  // Escape to pause
  document.addEventListener("keydown", onKeydown);

  // HUD buttons
  const hintBtn = document.querySelector(".btn-hint");
  const muteBtn = document.querySelector(".btn-mute");

  hintBtn?.addEventListener("click", () => {
    _dispatch({ type: "REQUEST_HINT" });
  });

  muteBtn?.addEventListener("click", () => {
    const next = !isMuted();
    setMuted(next);
    updateMuteButton(muteBtn);
  });

  // Delegated clicks on scene hotspots and inventory items
  const scene = document.querySelector(".scene");
  const invBar = document.querySelector(".inventory-bar");

  scene?.addEventListener("click", (e) => {
    const candleEl = e.target.closest("[data-candle]");
    if (candleEl) {
      _dispatch({ type: "ADVANCE_CANDLE", candleNum: Number(candleEl.dataset.candle) });
      return;
    }
    const hs = e.target.closest("[data-hotspot-id]");
    if (hs) {
      const hotspotId = hs.dataset.hotspotId;
      // If an inventory item is selected and this is a use_item hotspot, dispatch USE_ITEM
      if (_selectedItemId) {
        _dispatch({ type: "USE_ITEM", itemId: _selectedItemId, hotspotId });
        _selectedItemId = null; // clear selection after use attempt
        return;
      }
      _dispatch({ type: "CLICK_HOTSPOT", hotspotId });
    }
  });

  invBar?.addEventListener("click", (e) => {
    const item = e.target.closest("[data-item-id]");
    if (item) {
      const itemId = item.dataset.itemId;
      // Select the item (for USE_ITEM); second click opens inspect
      if (_selectedItemId === itemId) {
        // Already selected — inspect it
        _dispatch({ type: "INSPECT_ITEM", itemId });
        _selectedItemId = null;
        updateInventorySelection(null);
      } else {
        _selectedItemId = itemId;
        updateInventorySelection(itemId);
      }
    }
  });

  // Update the mute button label at mount
  updateMuteButton(muteBtn);
}

function unlockAudio() {
  resumeContext();
}

function onKeydown(e) {
  if (e.key === "Escape") {
    _dispatch({ type: "PAUSE_TOGGLE", now: Date.now() });
  }
}

function updateMuteButton(muteBtn) {
  if (!muteBtn) return;
  if (isNoAudio()) {
    muteBtn.textContent = "No Audio";
    muteBtn.disabled = true;
    muteBtn.setAttribute("aria-label", "Audio not supported on this browser");
  } else {
    muteBtn.textContent = isMuted() ? "🔇 Muted" : "🔊 Sound On";
    muteBtn.setAttribute(
      "aria-label",
      isMuted() ? "Unmute sound" : "Mute sound"
    );
  }
}

function updateInventorySelection(itemId) {
  document.querySelectorAll(".inventory-item").forEach((el) => {
    el.classList.toggle("inventory-item--selected", el.dataset.itemId === itemId);
    el.setAttribute(
      "aria-pressed",
      el.dataset.itemId === itemId ? "true" : "false"
    );
  });
}
