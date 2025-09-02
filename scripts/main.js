// ============================================================================
// PATH: scripts/main.js
// VERSION: 2.2.0 (2025-09-02, mid-bg integration)
// PURPOSE: Entry point for the Interactive World demo. Bootstraps the grid,
//          floating zones, forms engine, drag physics, and (new) midground
//          background canvas (stars/nebula).
// RELATED FEATURES: Scene bootstrapping, background grid, interactive bubbles,
//                   forms engine (central text + option tiles),
//                   drag + inertia physics, camera focus, starfield.
// LANGUAGE: JavaScript (ES6 Modules)
// IMPORTS FROM: grid.js, interactiveZones.js, worldAndPhysics.js, formsEngine.js,
//               background.js (midground canvas)
// IMPORTED BY: index.html
//
// PUBLIC FLOW:
//   1. Setup grid (generateGrid).
//   2. Initialize forms engine with hooks (focus tilt only).
//   3. Create floating interactive zones (bubbles).
//   4. Enable drag + inertia physics.
//   5. Handle click-outside to deactivate forms.
//   6. NEW: Initialize midground canvas starfield.
// NOTES:
//   - Debug logging reduced to essentials.
//   - Centering handled by interactiveZones.js, not here.
//   - Midground is transparent, so glow colors show through.
// ============================================================================

import { generateGrid } from './grid.js';
import { createInteractiveZones } from './interactiveZones.js';
import {
  setupWorldDragging,
  enterFocusMode,
  exitFocusMode,
} from './worldAndPhysics.js';
import {
  initFormsEngine,
  isActive as isFormActive,
  deactivate as deactivateForm
} from './formsEngine.js';
// NEW: midground starfield/nebula background
import { initBackground, updateBackgroundMouse } from './cosmicBackground.js';

// --- Debug helper (minimal) ---
const log = (...args) => console.log('[main]', ...args);

document.addEventListener('DOMContentLoaded', () => {
  log('DOMContentLoaded → initialization starting');

  // --- Core DOM refs ---
  const viewport = document.querySelector('.world-viewport');
  const grid = document.querySelector('.background-grid');
  const content = document.querySelector('.world-content');
  const central = document.querySelector('.central-message');
  const midCanvas = document.getElementById('mid-bg-canvas'); // NEW

  // --- Grid sizing ---
  const gridRows = 20;
  const gridCols = 20;
  grid.style.setProperty('--grid-cols', gridCols);
  grid.style.gridTemplateColumns = `repeat(${gridCols}, 1fr)`;

  // --- Interactive bubbles definition ---
  const interactiveItems = [
    { id: 'start-here', label: 'START HERE', emoji: '🚀', color: 'rgba(255, 165, 0, 0.7)', top: '10%', left: '10%' },
    { id: 'portfolio', label: 'PORTFOLIO', emoji: '💼', color: 'rgba(255, 0, 128, 0.7)', top: '65%', left: '15%' },
    { id: 'team', label: 'TEAM', emoji: '👯', color: 'rgba(0, 255, 127, 0.7)', top: '20%', left: '60%' },
    { id: 'insights', label: 'INSIGHTS', emoji: '💡', color: 'rgba(255, 215, 0, 0.7)', top: '75%', left: '85%' },
    { id: 'pricing', label: 'PRICING', emoji: '💲', color: 'rgba(152, 251, 152, 0.7)', top: '80%', left: '35%' },
    { id: 'testimonials', label: 'TESTIMONIALS', emoji: '💬', color: 'rgba(218, 112, 214, 0.7)', top: '55%', left: '80%' },
    { id: 'contact', label: 'CONTACT', emoji: '📧', color: 'rgba(0, 191, 255, 0.7)', top: '15%', left: '85%' }
  ];

  // --- Grid setup ---
  generateGrid(grid, gridRows, gridCols);

  // --- Tile lookup helper ---
  const getTileByRC = (r, c) => document.getElementById(`${r}${c}`) || null;

  // --- Forms engine initialization (focus tilt only) ---
  initFormsEngine({
    gridRoot: grid,
    centralRoot: central,
    getTileByRC,
    onActivated: () => {
      enterFocusMode({ rotateX: 60, animate: true });
    },
    onStateRendered: () => { /* no-op: camera centering handled by zones */ },
    onDeactivated: () => {
      exitFocusMode({ animate: true });
    }
  });

  // --- Place floating interactive bubbles ---
  createInteractiveZones(content, interactiveItems);

  // --- Enable drag physics ---
  setupWorldDragging(viewport, grid, content);

  // --- Click-outside form deactivation ---
  const CLICK_THRESHOLD = 8;
  let downPos = null;
  const isOnOptionTile = (el) => !!el?.closest?.('.grid-tile.is-option');

  // Mouse
  viewport.addEventListener('mousedown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });
  viewport.addEventListener('mouseup', (e) => {
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (dist <= CLICK_THRESHOLD && isFormActive() && !isOnOptionTile(e.target)) {
      deactivateForm();
      exitFocusMode({ animate: true });
    }
    downPos = null;
  });

  // Touch
  viewport.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      downPos = { x: t.clientX, y: t.clientY };
    }
  }, { passive: true });

  viewport.addEventListener('touchend', (e) => {
    if (!downPos) return;
    const t = e.changedTouches?.[0];
    if (!t) return;
    const dist = Math.hypot(t.clientX - downPos.x, t.clientY - downPos.y);
    const upEl = document.elementFromPoint(t.clientX, t.clientY);
    if (dist <= CLICK_THRESHOLD && isFormActive() && !upEl?.closest?.('.grid-tile.is-option')) {
      deactivateForm();
      exitFocusMode({ animate: true });
    }
    downPos = null;
  }, { passive: true });

  // --- NEW: Midground canvas initialization ---
  if (midCanvas) {
    log('Initializing midground canvas background');
    initBackground(midCanvas);

    // Forward mouse position → subtle star attraction
    viewport.addEventListener('mousemove', (e) => {
      updateBackgroundMouse(e.clientX, e.clientY);
    });
    viewport.addEventListener('mouseleave', () => {
      updateBackgroundMouse(null, null);
    });
  }

  log('Initialization sequence completed');
});
