// ============================================================================
// PATH: scripts/worldAndPhysics.js
// VERSION: 2.0.0 (2025-09-02, refactor + debug)
// PURPOSE: Camera/World controls: drag, inertia, and focus. Adds centerView()
//          and animateTo() for programmatic camera moves. Keeps API compatible.
// RELATED: Background grid parallax, forms focus, click-outside deactivate.
// LANGUAGE: JavaScript (ES6 Modules)
// IMPORTS FROM: (none)
// IMPORTED BY: scripts/main.js
//
// PUBLIC API:
//   setupWorldDragging(viewport, grid, content)
//   enterFocusMode(opts)
//   exitFocusMode(opts)
//   isFocusModeActive()
//   centerView(opts)
//   animateTo(opts)
//   setMovementLimits({ x, y })
//   getCameraState()
//
// NOTES:
//  - One-liners precede each section/function for fast scanning.
//  - 🔳Candidate Module markers indicate clean split points.
//  - DEBUG SECTION clearly marked at bottom.
// ============================================================================

/* ----------------------------- Module state -------------------------------- */
let VP = null;     // viewport (.world-viewport)
let GRID = null;   // .background-grid
let CONTENT = null;// .world-content

let currentTranslateX = 0;
let currentTranslateY = 0;
let velocityX = 0;
let velocityY = 0;
let animationFrameId = 0;

let movementLimitX = 400;
let movementLimitY = 250;

let isDragging = false;
let startX, startY;
let startTranslateX, startTranslateY;
let lastX, lastY;
let timestamp;

const friction = 0.95;

let baseRotateXDeg = 70;
let baseTranslateYPct = 20;
let baseScale = 1.2;

let isFocusMode = false;

/* ------------------------------ Math utils --------------------------------- */
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) =>
  (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* -------------------------- Transform helpers ------------------------------ */
const baseGridTransformString = () =>
  `rotateX(${baseRotateXDeg}deg) translateY(${baseTranslateYPct}%) scale(${baseScale})`;

function applyTransform() {
  if (!GRID || !CONTENT) return;
  GRID.style.transform =
    `translateX(${currentTranslateX}px) translateY(${currentTranslateY}px) ${baseGridTransformString()}`;
  CONTENT.style.transform =
    `translateX(${currentTranslateX}px) translateY(${currentTranslateY}px)`;

  // DEBUG: log camera state
  dbg('applyTransform', { x: currentTranslateX, y: currentTranslateY });
}

function setTransition(enabled, ms = 450) {
  const t = enabled ? `transform ${ms}ms cubic-bezier(.22,.61,.36,1)` : 'none';
  if (GRID) GRID.style.transition = t;
  if (CONTENT) CONTENT.style.transition = t;
}

/* ------------------------------ Inertia loop ------------------------------- */
function inertiaLoop() {
  if (Math.abs(velocityX) < 0.01 && Math.abs(velocityY) < 0.01) {
    velocityX = 0;
    velocityY = 0;
    animationFrameId = 0;
    return;
  }

  currentTranslateX += velocityX * 16.67;
  currentTranslateY += velocityY * 16.67;
  velocityX *= friction;
  velocityY *= friction;

  if (currentTranslateX > movementLimitX || currentTranslateX < -movementLimitX) {
    currentTranslateX = clamp(currentTranslateX, -movementLimitX, movementLimitX);
    velocityX = 0;
  }
  if (currentTranslateY > movementLimitY || currentTranslateY < -movementLimitY) {
    currentTranslateY = clamp(currentTranslateY, -movementLimitY, movementLimitY);
    velocityY = 0;
  }

  applyTransform();
  animationFrameId = requestAnimationFrame(inertiaLoop);
}

/* ------------------------------- Drag logic -------------------------------- */
function startDrag(clientX, clientY) {
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  isDragging = true;
  startX = clientX;
  startY = clientY;
  lastX = clientX;
  lastY = clientY;
  timestamp = performance.now();
  startTranslateX = currentTranslateX;
  startTranslateY = currentTranslateY;
  velocityX = 0;
  velocityY = 0;

  if (VP) VP.style.cursor = 'grabbing';
  document.body.style.userSelect = 'none';
  setTransition(false);

  dbg('startDrag', { startX, startY });
}

function drag(clientX, clientY) {
  if (!isDragging) return;

  const now = performance.now();
  const deltaTime = now - timestamp;
  timestamp = now;

  if (deltaTime > 0) {
    const deltaX = clientX - lastX;
    const deltaY = clientY - lastY;
    velocityX = 0.8 * (deltaX / deltaTime) + 0.2 * velocityX;
    velocityY = 0.8 * (deltaY / deltaTime) + 0.2 * velocityY;
    lastX = clientX;
    lastY = clientY;
  }

  const tempTranslateX = startTranslateX + (clientX - startX);
  const tempTranslateY = startTranslateY + (clientY - startY);

  currentTranslateX = clamp(tempTranslateX, -movementLimitX, movementLimitX);
  currentTranslateY = clamp(tempTranslateY, -movementLimitY, movementLimitY);

  applyTransform();
}

function endDrag() {
  if (!isDragging) return;
  isDragging = false;
  if (VP) VP.style.cursor = 'grab';
  document.body.style.userSelect = '';
  setTransition(false);
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  animationFrameId = requestAnimationFrame(inertiaLoop);

  dbg('endDrag', { x: currentTranslateX, y: currentTranslateY });
}

/* ------------------------ Programmatic camera moves ------------------------ */
export function centerView(opts = {}) {
  dbg('centerView called', opts);
  const {
    animate = true,
    duration = 450,
    easing = 'out',
  } = opts;

  return animateTo({ x: 0, y: 0, duration, easing }).then(() =>
    dbg('centerView finished', { x: currentTranslateX, y: currentTranslateY })
  );
}

export function animateTo(opts = {}) {
  const {
    x = 0,
    y = 0,
    duration = 450,
    easing = 'out',
  } = opts;

  const startX = currentTranslateX;
  const startY = currentTranslateY;
  const endX = clamp(x, -movementLimitX, movementLimitX);
  const endY = clamp(y, -movementLimitY, movementLimitY);

  const startTime = performance.now();
  const ease = easing === 'inout' ? easeInOutCubic : easeOutCubic;

  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  setTransition(false);

  dbg('animateTo start', { startX, startY, endX, endY });

  return new Promise((resolve) => {
    function step() {
      const t = Math.min(1, (performance.now() - startTime) / duration);
      const k = ease(t);

      currentTranslateX = startX + (endX - startX) * k;
      currentTranslateY = startY + (endY - startY) * k;
      applyTransform();

      if (t < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        animationFrameId = 0;
        dbg('animateTo end', { x: currentTranslateX, y: currentTranslateY });
        resolve();
      }
    }
    animationFrameId = requestAnimationFrame(step);
  });
}

/* --------------------------- Limits & inspection --------------------------- */
export function setMovementLimits({ x, y } = {}) {
  if (typeof x === 'number') movementLimitX = Math.max(0, x);
  if (typeof y === 'number') movementLimitY = Math.max(0, y);
  currentTranslateX = clamp(currentTranslateX, -movementLimitX, movementLimitX);
  currentTranslateY = clamp(currentTranslateY, -movementLimitY, movementLimitY);
  applyTransform();
}

export function getCameraState() {
  return Object.freeze({
    x: currentTranslateX,
    y: currentTranslateY,
    rotateX: baseRotateXDeg,
    translateYPct: baseTranslateYPct,
    scale: baseScale,
    focus: isFocusMode,
    limits: { x: movementLimitX, y: movementLimitY },
  });
}

/* --------------------------- Public API (setup) ---------------------------- */
export function setupWorldDragging(viewport, grid, content) {
  VP = viewport;
  GRID = grid;
  CONTENT = content;

  dbg('setupWorldDragging refs', { VP: !!VP, GRID: !!GRID, CONTENT: !!CONTENT });

  if (VP) VP.style.cursor = 'grab';
  setTransition(false);
  applyTransform();

  VP.addEventListener('mousedown', (e) => startDrag(e.clientX, e.clientY));
  VP.addEventListener('mousemove', (e) => drag(e.clientX, e.clientY));
  VP.addEventListener('mouseup', endDrag);
  VP.addEventListener('mouseleave', endDrag);

  VP.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      e.preventDefault();
      startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });

  VP.addEventListener('touchmove', (e) => {
    if (e.touches.length === 1) {
      e.preventDefault();
      drag(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });

  VP.addEventListener('touchend', endDrag);
  VP.addEventListener('touchcancel', endDrag);
}

/* ---------------------------- Public API (focus) --------------------------- */
export function enterFocusMode(opts = {}) {
  isFocusMode = true;

  const {
    rotateX = 60,
    translateY = 20,
    scale = 1.2,
    animate = true,
  } = opts;

  baseRotateXDeg = rotateX;
  baseTranslateYPct = translateY;
  baseScale = scale;

  setTransition(animate, 450);
  applyTransform();

  dbg('enterFocusMode', { rotateX, translateY, scale });
}

export function exitFocusMode(opts = {}) {
  isFocusMode = false;

  const { animate = true } = opts;

  baseRotateXDeg = 70;
  baseTranslateYPct = 20;
  baseScale = 1.2;

  setTransition(animate, 350);
  applyTransform();

  dbg('exitFocusMode restored defaults');
}

export function isFocusModeActive() {
  return isFocusMode;
}

/* ------------------------------- DEBUG SECTION ------------------------------
   Toggle DEBUG_CAM at the top to silence logs. Remove entire dbg() calls later.
----------------------------------------------------------------------------- */
const DEBUG_CAM = true;
function dbg(...a) { if (DEBUG_CAM) console.debug('[cam]', ...a); }
