// js/ui/modals.js
// Modal overlay lifecycle — win, lose, item inspect, hint.

let _currentModal = null;
let _triggerElement = null;

/**
 * Open a modal overlay.
 * @param {object} config
 * @param {string}   config.id             - unique modal id
 * @param {string}   config.title          - heading text
 * @param {string}   config.bodyHTML       - inner HTML for the body section
 * @param {Array<{label:string, id:string, primary?:boolean}>} config.buttons
 * @param {Function} config.onButton       - called with button id on click
 * @param {Element}  [config.triggerElement] - element to restore focus to on close
 */
export function openModal(config) {
  closeModal(); // close any existing modal first

  _triggerElement = config.triggerElement ?? document.activeElement;

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", `modal-title-${config.id}`);
  overlay.id = `modal-${config.id}`;

  const dialog = document.createElement("div");
  dialog.className = "modal-dialog";

  const heading = document.createElement("h2");
  heading.id = `modal-title-${config.id}`;
  heading.className = "modal-title";
  heading.textContent = config.title;
  dialog.appendChild(heading);

  const body = document.createElement("div");
  body.className = "modal-body";
  body.innerHTML = config.bodyHTML;
  dialog.appendChild(body);

  if (config.buttons && config.buttons.length > 0) {
    const btnRow = document.createElement("div");
    btnRow.className = "modal-buttons";
    config.buttons.forEach((btn) => {
      const el = document.createElement("button");
      el.className = "modal-btn" + (btn.primary ? " modal-btn--primary" : "");
      el.textContent = btn.label;
      el.dataset.btnId = btn.id;
      el.addEventListener("click", () => {
        if (config.onButton) config.onButton(btn.id);
      });
      btnRow.appendChild(el);
    });
    dialog.appendChild(btnRow);
  }

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  _currentModal = overlay;

  // Trap focus inside modal
  overlay.addEventListener("keydown", trapFocus);

  // Focus first button or the dialog itself
  const firstBtn = overlay.querySelector("button");
  if (firstBtn) {
    firstBtn.focus();
  } else {
    dialog.setAttribute("tabindex", "-1");
    dialog.focus();
  }
}

/**
 * Close the current modal and restore focus.
 */
export function closeModal() {
  if (!_currentModal) return;
  _currentModal.removeEventListener("keydown", trapFocus);
  _currentModal.remove();
  _currentModal = null;
  if (_triggerElement && typeof _triggerElement.focus === "function") {
    _triggerElement.focus();
  }
  _triggerElement = null;
}

/** Returns true if a modal is currently open. */
export function isModalOpen() {
  return _currentModal !== null;
}

// ---------------------------------------------------------------------------
// Focus trap
// ---------------------------------------------------------------------------

function trapFocus(e) {
  if (e.key !== "Tab") return;
  const focusable = Array.from(
    _currentModal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.disabled);

  if (focusable.length === 0) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (e.shiftKey) {
    if (document.activeElement === first) {
      e.preventDefault();
      last.focus();
    }
  } else {
    if (document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}
