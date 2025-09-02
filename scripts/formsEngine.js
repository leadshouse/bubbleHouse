// ============================================================================
// PATH: scripts/formsEngine.js
// PURPOSE: Controls the multi-state forms triggered by bubbles (zones).
//          - Tracks the active form and current step (state 1–4)
//          - Updates the central message with the current question
//          - Maps the current state's options to tiles 89, 810, 811, 812
//          - Exposes focus-friendly hooks (onActivated/onStateRendered/onDeactivated)
// RELATED FEATURES: Zone clicks, central message text, grid option tiles,
//                   camera focus mode integration.
// LANGUAGE: JavaScript (ES6 Modules)
// IMPORTS FROM: (none)
// IMPORTED BY: scripts/main.js (engine init), scripts/interactiveZones.js (startForm)
// LEARNINGS:
// - Keep DOM listeners isolated to the four option tiles and clean them up
//   between states to avoid stacking handlers.
// - Be resilient: if the grid tiles don't yet have `.tile-label`, create it on demand.
// - Provide UI-agnostic hooks so main.js/world physics can react (focus camera).
// ============================================================================

/** Engine state (module-local) */
let activeFormKey = null;   // e.g., 'start_here' | 'contact' | 'pricing'
let stateIndex = 0;         // 0..3

/** Injected refs & callbacks */
let refs = null;            // { gridRoot, centralRoot, getTileByRC }
let cbs  = {};              // { onActivated, onStateRendered, onDeactivated }

/** Snapshot of initial central text (to restore on deactivate) */
let initialCentral = { h1: '', p2: '', p3: '' };

/** Fixed coordinates for option tiles (row 8, cols 9–12) */
const TILE_COORDS = [
  { r: 6, c: 9  }, // "89"
  { r: 6, c: 10 }, // "810"
  { r: 6, c: 11 }, // "811"
  { r: 6, c: 12 }, // "812"
];

/**
 * Initialize the engine with DOM references and optional callbacks.
 * @param {Object} params
 * @param {HTMLElement} params.gridRoot
 * @param {HTMLElement} params.centralRoot
 * @param {(r:number,c:number)=>HTMLElement|null} params.getTileByRC
 * @param {Function} [params.onActivated]      // () => void
 * @param {Function} [params.onStateRendered]  // ({formKey, stateIndex, optionTiles}) => void
 * @param {Function} [params.onDeactivated]    // () => void
 */
export function initFormsEngine({
  gridRoot,
  centralRoot,
  getTileByRC,
  onActivated,
  onStateRendered,
  onDeactivated
}) {
  refs = { gridRoot, centralRoot, getTileByRC };
  cbs  = { onActivated, onStateRendered, onDeactivated };

  if (typeof getTileByRC !== 'function') {
    throw new Error('[formsEngine] initFormsEngine requires getTileByRC(r,c) helper.');
  }

  // Snapshot initial central text so we can restore it on deactivate.
  if (centralRoot) {
    initialCentral.h1 = centralRoot.querySelector('.line-1')?.textContent ?? '';
    initialCentral.p2 = centralRoot.querySelector('.line-2')?.textContent ?? '';
    initialCentral.p3 = centralRoot.querySelector('.line-3')?.textContent ?? '';
  }
}

/**
 * Start a form by its key. Resets progress to the first state and renders UI.
 * Triggers onActivated() and onStateRendered() so the camera can focus.
 * @param {string} formKey
 * @param {Object} formsConfig
 */
export function startForm(formKey, formsConfig) {
  if (!formsConfig?.forms?.[formKey]) {
    console.warn('[formsEngine] Unknown form key:', formKey);
    return;
  }
  activeFormKey = formKey;
  stateIndex = 0;

  // Notify activation (e.g., enter camera focus mode)
  try { cbs.onActivated?.(); } catch (e) { /* no-op */ }

  renderState(formsConfig);
}

/**
 * Handle user selection of an option label. Advances to next state or completes.
 * Calls onStateRendered() after advancing so camera can refocus on updated options.
 * @param {string} optionLabel
 * @param {Object} formsConfig
 */
export function selectOption(optionLabel, formsConfig) {
  const form = getActiveForm(formsConfig);
  if (!form) return;

  const current = form.states[stateIndex];
  const isCorrect = current?.correct === optionLabel; // reserved for future feedback

  if (stateIndex < form.states.length - 1) {
    stateIndex += 1;
    renderState(formsConfig);
  } else {
    completeForm(form);
  }
}

/** External helpers */
export function getActiveFormKey() { return activeFormKey; }
export function getCurrentStateIndex() { return stateIndex; }
export function isActive() { return !!activeFormKey; }

/**
 * Deactivate current form: clear option tiles, restore central text, drop state.
 * Triggers onDeactivated() so the camera can exit focus mode.
 */
export function deactivate() {
  if (!activeFormKey) return;

  clearOptionTiles();
  restoreCentralText();
  activeFormKey = null;
  stateIndex = 0;

  // Notify deactivation (e.g., exit camera focus mode)
  try { cbs.onDeactivated?.(); } catch (e) { /* no-op */ }
}

/* ---------------------------- Internal logic ----------------------------- */

function getActiveForm(formsConfig) {
  const forms = formsConfig?.forms || {};
  return forms[activeFormKey] || null;
}

/** Render central text + option tiles for current state and notify via callback */
function renderState(formsConfig) {
  if (!refs) return;
  const form = getActiveForm(formsConfig);
  if (!form) return;

  const state = form.states?.[stateIndex];
  if (!state) return;

  // Update central message
  updateCentralText(form.title, state.question);

  // Reset/clear previous option tiles
  clearOptionTiles();

  // Map up to 4 options to fixed tiles 89, 810, 811, 812
  const options = Array.isArray(state.options) ? state.options.slice(0, 4) : [];
  const optionTiles = [];

  options.forEach((label, idx) => {
    const { r, c } = TILE_COORDS[idx];
    const tile = refs.getTileByRC(r, c);
    if (!tile) return;

    tile.classList.add('is-option');

    // Find or create a label element inside the tile
    let labelEl = tile.querySelector('.tile-label');
    if (!labelEl) {
      // Be resilient: if grid.js hasn't added structured content yet, create one.
      labelEl = document.createElement('div');
      labelEl.className = 'tile-label';
      tile.appendChild(labelEl);
    }
    labelEl.textContent = label;

    // Attach a single-use handler reference so we can remove it later
    const onClick = () => selectOption(label, formsConfig);
    tile.__optionHandler__ = onClick;
    tile.addEventListener('click', onClick, { passive: true });

    optionTiles.push(tile);
  });

  // Optional guidance line
  setHint('Choose an option on the grid.');

  // Notify renderer so camera can focus on the four tiles of this state
  try {
    cbs.onStateRendered?.({ formKey: activeFormKey, stateIndex, optionTiles });
  } catch (e) { /* no-op */ }
}

/** Remove interactivity and labels from the four option tiles */
function clearOptionTiles() {
  TILE_COORDS.forEach(({ r, c }) => {
    const tile = refs.getTileByRC(r, c);
    if (!tile) return;

    tile.classList.remove('is-option');

    // Clear dynamic label if present
    const labelEl = tile.querySelector('.tile-label');
    if (labelEl) labelEl.textContent = '';

    // Detach previous click handler if any
    if (tile.__optionHandler__) {
      tile.removeEventListener('click', tile.__optionHandler__);
      delete tile.__optionHandler__;
    }
  });
}

/** Finalize a form: thank the user and clear option tiles, then deactivate */
function completeForm(form) {
  updateCentralText(form.title, 'Thanks — you’re all set!');
  setHint(' ');
  clearOptionTiles();

  // Immediately deactivate so camera can exit focus mode
  activeFormKey = null;
  stateIndex = 0;
  try { cbs.onDeactivated?.(); } catch (e) { /* no-op */ }
}

/** Central message helpers */
function updateCentralText(title, question) {
  const root = refs?.centralRoot;
  if (!root) return;

  const h1 = root.querySelector('.line-1');
  const p2 = root.querySelector('.line-2');

  if (h1) h1.textContent = title || '';
  if (p2) p2.textContent = question || '';
}

function setHint(text) {
  const root = refs?.centralRoot;
  if (!root) return;
  const p3 = root.querySelector('.line-3');
  if (p3) p3.textContent = text || '';
}

function restoreCentralText() {
  const root = refs?.centralRoot;
  if (!root) return;

  const h1 = root.querySelector('.line-1');
  const p2 = root.querySelector('.line-2');
  const p3 = root.querySelector('.line-3');

  if (h1) h1.textContent = initialCentral.h1 || '';
  if (p2) p2.textContent = initialCentral.p2 || '';
  if (p3) p3.textContent = initialCentral.p3 || '';
}
