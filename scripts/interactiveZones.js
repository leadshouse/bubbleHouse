// ============================================================================
// PATH: scripts/interactiveZones.js
// PURPOSE: Dynamically creates glowing interactive navigation zones on the
//          world content layer. Clicking certain zones starts a multi-state form
//          (via formsEngine) that updates the central text and option tiles.
// RELATED FEATURES: Navigation zones, click interactions, forms engine.
// LANGUAGE: JavaScript (ES6 Modules)
// IMPORTS FROM:
//   - startForm (formsEngine.js) → kicks off a form flow
//   - formsConfig (formsConfig.js) → data for all forms
// IMPORTED BY: scripts/main.js → during initialization of zones.
// LEARNINGS:
// - Previously wired "Contact" to open a modal; that code is now disabled.
// - Zones now map to form keys (e.g., start-here → start_here).
//
// ============================================================================

import { startForm } from './formsEngine.js';
import { formsConfig } from './formsConfig.js';
import { centerView } from './worldAndPhysics.js';


// Interactive zones module
export function createInteractiveZones(content, interactiveItems /* , showContactForm */) {
  const zonesContainer = document.createElement('div');
  content.appendChild(zonesContainer);

  // Map zone IDs to formsConfig keys
  const zoneToFormKey = {
    'start-here': 'start_here',
    'contact': 'contact',
    'pricing': 'pricing'
    // Other zones (portfolio, team, insights, testimonials) remain demo alerts
  };

  interactiveItems.forEach(item => {
    const zone = document.createElement('div');
    zone.className = 'interactive-zone';
    zone.id = `${item.id}-zone`;
    zone.style.top = item.top;
    zone.style.left = item.left;
    zone.style.setProperty('--glow-color', item.color);

    // Randomize roam animation duration/delay for natural floating effect
    const randomDuration = 30 + Math.random() * 15;
    const randomDelay = -Math.random() * randomDuration;
    zone.style.setProperty('--roam-duration', `${randomDuration}s`);
    zone.style.setProperty('--roam-delay', `${randomDelay}s`);

    // Zone markup
    zone.innerHTML = `
      <div class="interactive-zone-content">
        <div class="glowing-sphere">${item.emoji}</div>
        <div class="label">${item.label}</div>
      </div>
    `;
    zonesContainer.appendChild(zone);

        // New behavior: if this zone maps to a form key, start that form; else demo.
    const formKey = zoneToFormKey[item.id];
    
    if (formKey) {
  zone.addEventListener('click', () => {
    console.log(`[zones] Bubble clicked → ${item.id} → calling centerView`);
    centerView({ animate: true, duration: 600, easing: 'inout' });

    startForm(formKey, formsConfig);
  });
} else {
  zone.addEventListener('click', () => {
    console.log(`[zones] Bubble clicked → ${item.id} → calling centerView`);
    centerView({ animate: true, duration: 600, easing: 'inout' });

    alert(`Navigating to ${item.label}... (This is a demo)`);
  });
}



  });
}
