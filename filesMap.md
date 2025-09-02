📘 JavaScript Files
1. contactForm.js

Legacy modal contact form handler.

Shows/hides the modal.

Handles cancel click, background click, and form submission (demo alert).

Entire system is deprecated: references are commented out in other files
.

2. formsConfig.js

Configuration-only file.

Defines forms (start_here, contact, pricing) with 4 states each.

Each state has id, question, options (≤4), and optional correct.

Keeps form data decoupled from logic
.

3. formsEngine.js

Core engine powering multi-state forms.

Tracks active form + state index.

Updates central message (line-1, line-2, line-3).

Maps up to 4 options onto fixed tiles 89, 810, 811, 812.

Cleans listeners between states; restores original text on deactivation.

Exposes hooks (onActivated, onStateRendered, onDeactivated) for camera/focus integration
.

4. grid.js

Grid generator.

Renders rows × cols of .grid-tile elements.

Each tile structured as:

<div class="tile-content">
  <div class="tile-label"></div>
  <div class="tile-id"></div>
</div>


Ensures debug IDs and dynamic labels coexist.

Validates API usage (rows/cols instead of legacy totalTiles)
.

5. interactiveZones.js

Navigation bubble logic.

Creates floating zones with emoji + labels.

Maps certain IDs (start-here, contact, pricing) → forms.

Launches forms via startForm when clicked.

Old modal wiring left commented with // CLEANUP
.

6. main.js

Scene bootstrapper.

Initializes grid, zones, forms engine, and drag physics.

Defines focus-mode hooks (reduce tilt on form activation).

Handles click-outside-to-deactivate logic for forms.

Keeps drag physics fully active during form interactions
.

7. worldAndPhysics.js

Drag + inertia camera system.

Implements click-drag and touch-drag with momentum.

Limits world movement (X/Y clamp).

Provides focus mode (reduced tilt, smoother scale) during forms.

Still allows dragging while focused
.

🎨 CSS Stylesheets
1. animations.css

Defines keyframe animations:

fadeRiseUp, zeroGravityFloat, floatAnimation, roamAnimation, pulse, etc.

Used for floating zones, pulsing glows, logo bubbles
.

2. background.css

Background visuals and grid styles.

Gradient glow backdrops.

Grid perspective and spacing.

.grid-tile base + structured content styling.

Styles for option tiles: glow borders + hover states
.

3. contactForm.css

Legacy contact modal styling.

Dark blurred backdrop.

Form container with transitions.

Styled inputs, buttons, hover states.

Not in use, but still loaded in HTML
.

4. content.css

Central content and logo styles.

.central-message with animated headline/paragraphs.

Sequential fade-in for lines 1–3.

#logo-wrapper: animated SVG with bubbles, pulsing glow
.

5. global.css

Global reset + variables.

Likely normalizes body, font, and background.

(Loaded first in HTML) — ensures consistent base.

6. layout.css

World viewport and content layout.

.world-viewport: full screen container with drag cursor.

.world-background: perspective wrapper for grid.

.world-content: central layer for zones and message
.

7. zones.css

Interactive bubble zones.

.interactive-zone: floating sphere with roam animation.

.glowing-sphere: glowing background + emoji.

.label: bold zone text.

Hover effects: scale up, stronger glow
.

🏗️ HTML Entry Point
index.html

Loads all CSS + fonts.

Renders world structure:

<div class="world-viewport">
  <div class="world-background">
    <div class="background-glows"></div>
    <div class="background-grid"></div>
  </div>
  <div class="world-content">
    <div class="central-message">...</div>
  </div>
  <div id="logo-wrapper">...</div>
</div>


Legacy contact modal exists but is commented out with <!-- clean next time -->.

Loads main.js (entry module) at the end
.

✅ Big Picture

Core UX = Grid + floating zones + central message.

Forms = Driven by formsConfig + formsEngine, injected into specific grid tiles.

Visuals = Animated glows, roaming spheres, floating logo bubbles.

Physics = Dragging with inertia, focus tilt on forms.

Legacy = Contact form modal still present in files but disabled.