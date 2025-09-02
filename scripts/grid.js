// ============================================================================
// PATH: scripts/grid.js
// PURPOSE: Generate a background grid of square tiles and (for debugging) show
//          each tile’s ID as "[row][col]". Provides a structured inner layout
//          so option labels can be injected later without breaking debug IDs.
// RELATED FEATURES: Background grid visuals, debugging/inspection of positions,
//                   multi-state forms that map options to specific tiles.
// LANGUAGE: JavaScript (ES6 modules)
// IMPORTS FROM: (none)
// IMPORTED BY: scripts/main.js → called during scene bootstrapping.
// LEARNINGS:
// - A previous mismatch (old API: totalTiles; new API: rows, cols) caused only
//   a single row (~20 tiles) to render. This version enforces rows/cols.
// - Switched from raw text to structured inner HTML so we can add option labels
//   (forms) while keeping a stable debug ID element.
// ============================================================================

/**
 * Generate a grid of tiles with IDs like "11 12 13 ... / 21 22 23 ..."
 * Each tile renders structured content:
 *   <div class="tile-content">
 *     <div class="tile-label"></div>  // dynamic option text (forms)
 *     <div class="tile-id">11</div>   // static debug id
 *   </div>
 *
 * @param {HTMLElement} grid - Container for the grid tiles.
 * @param {number} rows - Number of rows to render.
 * @param {number} cols - Number of columns to render.
 */
export function generateGrid(grid, rows, cols) {
  // ---- Guardrails: ensure new API is used correctly ------------------------
  if (typeof rows !== 'number' || typeof cols !== 'number') {
    throw new Error(
      '[grid.js] generateGrid(grid, rows, cols) requires numeric rows & cols. ' +
      'Detected legacy call signature; please update main.js.'
    );
  }

  // Keep CSS grid columns in sync with JS config (backup to main.js setting).
  grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

  // Clear any existing tiles to avoid duplicates during hot reloads, etc.
  grid.innerHTML = '';

  // ---- Create tiles ---------------------------------------------------------
  let created = 0;
  for (let row = 1; row <= rows; row++) {
    for (let col = 1; col <= cols; col++) {
      const tile = document.createElement('div');
      tile.classList.add('grid-tile');

      const tileId = `${row}${col}`;
      tile.id = tileId;
      tile.dataset.row = String(row);
      tile.dataset.col = String(col);
      tile.setAttribute('aria-label', `Grid tile ${row},${col}`);

      // Only show text if this tile is meant to display content
      // (Assume a function or array is used to determine which tiles get content)
      // For now, leave tile-label and tile-id blank
      tile.innerHTML = `
        <div class="tile-content">
          <div class="tile-label"></div>
          <div class="tile-id"></div>
        </div>
      `;

      grid.appendChild(tile);
      created++;
    }
  }

  // ---- Sanity check: verify we created rows*cols tiles ----------------------
  if (created !== rows * cols) {
    // Don’t throw (avoid breaking UI), but warn loudly for fast diagnosis.
    // eslint-disable-next-line no-console
    console.warn(
      `[grid.js] Expected ${rows * cols} tiles, created ${created}. ` +
      'Check loops and callers.'
    );
  }
}
