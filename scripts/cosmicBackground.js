/* =============================================================================
   
PATH: scripts/cosmicBackground.js
BACKGROUND ANIMATION MODULE
   PURPOSE:
     - Provides a starfield + nebula background effect.
     - Transparent so underlying glow colors remain visible.
   EXPORTS:
     1. initBackground(canvasEl) → starts the animation.
     2. updateBackgroundMouse(x,y) → updates mouse gravity position.
   =============================================================================
*/

 /* =============================================================================
        BACKGROUND ANIMATION MODULE
        ============================================================================= */

        // ============================================================================
        // SECTION 1: MODULE STATE
        // ============================================================================
        let canvas, ctx;
        let width, height, time = 0;
        let stars, nebulae;
        let mouseX = null, mouseY = null;

        // ============================================================================
        // SECTION 2: CONFIGURATION CONSTANTS
        // ============================================================================
        // Dials for easy adjustment
        // To adjust the background color, change the r, g, b values (0-255).
        const BG_COLOR = '0, 0, 100'; // black
        // To adjust the transparency, change the alpha value from 0.0 (fully transparent) to 1.0 (fully opaque).
        const BG_TRANSPARENCY = 0;

        const NUM_STARS = 200;
        const NUM_NEBULAE = 10;
        const MOUSE_INFLUENCE_RADIUS = 150;
        const MOUSE_GRAVITY_STRENGTH = 6;
        const STAR_COLORS = [
            { min: 0,   max: 40,   sat: 90,   light: 65 },  // red/orange
            { min: 40,  max: 70,   sat: 90,   light: 70 },  // yellow
            { min: 190, max: 260, sat: 100, light: 85 },  // blue/white
            { min: 0,   max: 360, sat: 0,   light: 100 }   // pure white
        ];

// ============================================================================
// SECTION 3: STAR CLASS
// ============================================================================
class Star {
  constructor() { this.reset(); }

  reset() {
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.z = Math.random() * 2 + 1;
    this.size = 0.5 * this.z;

    this.maxOpacity = 0.4 + Math.random() * 0.5;
    this.currentOpacity = this.maxOpacity;

    this.pulsing = Math.random() < 0.1;
    this.pulsePhase = Math.random() * Math.PI * 2;

    this.vx = (Math.random() - 0.5) * 0.1;
    this.vy = (Math.random() - 0.5) * 0.1;

    this.isFading = false;

    const palette = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
    this.hue = palette.min + Math.random() * (palette.max - palette.min);
    this.sat = palette.sat;
    this.light = palette.light;
  }

  update(gravityWells) {
    // Handle fading when near nebula center
    if (this.isFading) {
      this.currentOpacity -= 0.005;
      if (this.currentOpacity <= 0) {
        this.reset();
        return;
      }
    } else {
      for (const well of gravityWells) {
        const dx = well.x - this.x;
        const dy = well.y - this.y;
        if (Math.sqrt(dx * dx + dy * dy) < well.size) {
          this.isFading = true;
          break;
        }
      }
    }

    // Gravity effects (nebulae + mouse)
    let total_ax = 0, total_ay = 0;
    const GRAVITY_CONSTANT = 1;

    for (const well of gravityWells) {
      const dx = well.x - this.x;
      const dy = well.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 1) {
        const force = GRAVITY_CONSTANT / (dist * 0.5);
        total_ax += (dx / dist) * force;
        total_ay += (dy / dist) * force;
      }
    }

    if (mouseX !== null && mouseY !== null) {
      const dx = mouseX - this.x;
      const dy = mouseY - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < MOUSE_INFLUENCE_RADIUS && dist > 1) {
        const force = MOUSE_GRAVITY_STRENGTH / (dist * 0.3);
        total_ax += (dx / dist) * force;
        total_ay += (dy / dist) * force;
      }
    }

    // Apply velocity
    this.vx += total_ax;
    this.vy += total_ay;
    this.vx *= 0.985;
    this.vy *= 0.985;
    this.x += this.vx;
    this.y += this.vy;

    if (this.pulsing) this.pulsePhase += 0.02;

    // Reset if leaving viewport (unless fading)
    if (!this.isFading &&
        (this.x < -20 || this.x > width + 20 || this.y < -20 || this.y > height + 20)) {
      this.reset();
    }
  }

  draw(ctx) {
    let r = this.size;
    if (this.pulsing) r *= 1 + 0.2 * Math.sin(this.pulsePhase);

    ctx.fillStyle = `hsla(${this.hue}, ${this.sat}%, ${this.light}%, ${this.currentOpacity})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ============================================================================
// SECTION 4: NEBULA CLASS
// ============================================================================
class Nebula {
  constructor() { this.reset(); }

  reset() {
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.baseSize = Math.random() * 180 + 120;

    this.vx = (Math.random() - 0.5) * 0.1;
    this.vy = (Math.random() - 0.5) * 0.1;

    this.size = this.baseSize;
    this.hue = 200 + Math.random() * 120;
    this.opacity = 0.1 + Math.random() * 0.1;
    this.pulsePhase = Math.random() * Math.PI * 2;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    if (this.x - this.size > width || this.x + this.size < 0) this.vx *= -1;
    if (this.y - this.size > height || this.y + this.size < 0) this.vy *= -1;

    this.pulsePhase += 0.01;
    this.size = this.baseSize * (0.95 + 0.05 * Math.sin(this.pulsePhase));
  }

  draw(ctx) {
    const g = ctx.createRadialGradient(
      this.x, this.y, this.size * 0.1,
      this.x, this.y, this.size
    );
    g.addColorStop(0.0, `hsla(${this.hue}, 80%, 55%, ${this.opacity})`);
    g.addColorStop(1.0, 'transparent');

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ============================================================================
// SECTION 5: CORE LOOP
// ============================================================================
function animate() {
  time++;

  // Transparent clear (instead of solid black fill)
  ctx.clearRect(0, 0, width, height);

  // Optional: additive blending for brighter overlays
  // ctx.globalCompositeOperation = 'lighter';

  nebulae.forEach(n => { n.update(); n.draw(ctx); });
  stars.forEach(s => { s.update(nebulae); s.draw(ctx); });

  requestAnimationFrame(animate);
}

function setup() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
  nebulae = Array.from({ length: NUM_NEBULAE }, () => new Nebula());
  stars = Array.from({ length: NUM_STARS }, () => new Star());
}

// ============================================================================
// SECTION 6: PUBLIC API
// ============================================================================

/**
 * Updates mouse position for gravity influence.
 * @param {number|null} x Mouse X, or null to disable.
 * @param {number|null} y Mouse Y, or null to disable.
 */
export function updateBackgroundMouse(x, y) {
  mouseX = x;
  mouseY = y;
}

/**
 * Initializes the starfield/nebula animation.
 * @param {HTMLCanvasElement} canvasEl Target canvas element.
 */
export function initBackground(canvasEl) {
  if (!canvasEl) {
    console.error("Background Error: Canvas element not provided.");
    return;
  }

  canvas = canvasEl;
  ctx = canvas.getContext('2d');

  setup();
  animate();

  window.addEventListener('resize', setup);
  console.log("Background animation initialized.");
}
