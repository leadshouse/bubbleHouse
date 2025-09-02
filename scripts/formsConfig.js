// ============================================================================
// PATH: scripts/formsConfig.js
// PURPOSE: Central, data-driven configuration for the multi-state forms that
//          are triggered by clicking bubbles (zones). Each form defines a title
//          and an ordered list of 4 states (question + up to 4 options).
// RELATED FEATURES: Central message updates, grid option tiles (row 8, cols 9–12).
// LANGUAGE: JavaScript (ES6 Modules)
// IMPORTS FROM: (none)
// IMPORTED BY: scripts/formsEngine.js (required), scripts/interactiveZones.js or
//              scripts/main.js (optional wiring).
// LEARNINGS:
// - Keep forms data separate from UI/logic so we can iterate quickly.
// - Each state should have <= 4 options because we map to tiles 89, 810, 811, 812.
//   Extra options will be ignored by the engine.
// ============================================================================

/**
 * @typedef {Object} FormState
 * @property {number} id                // 1..4
 * @property {string} question          // Central text for this step
 * @property {string[]} options         // Up to 4 options (maps to tiles 89, 810, 811, 812)
 * @property {string} [correct]         // Optional correctness key (for future feedback)
 */

/**
 * @typedef {Object} FormDefinition
 * @property {string} title
 * @property {FormState[]} states
 */

/**
 * @typedef {Object} FormsConfig
 * @property {Record<string, FormDefinition>} forms
 */

/** @type {FormsConfig} */
export const formsConfig = {
  forms: {
    start_here: {
      title: "Start Here",
      states: [
        { id: 1, question: "What brings you here today?", options: ["Learn", "Buy"], correct: "Learn" },
        { id: 2, question: "How did you hear about us?", options: ["Friend", "Web Search", "Ad"], correct: "Web Search" },
        { id: 3, question: "Do you prefer text or video content?", options: ["Text", "Video"], correct: "Video" },
        { id: 4, question: "Would you like to sign up for updates?", options: ["Yes", "No"], correct: "Yes" }
      ]
    },

    contact: {
      title: "Contact Form",
      states: [
        { id: 1, question: "What’s your reason for contacting us?", options: ["Support", "Sales", "Other"], correct: "Support" },
        { id: 2, question: "Preferred response method?", options: ["Email", "Phone"], correct: "Email" },
        { id: 3, question: "How urgent is this?", options: ["Low", "Medium", "High"], correct: "High" },
        { id: 4, question: "Would you like to receive a follow-up survey?", options: ["Yes", "No"], correct: "No" }
      ]
    },

    pricing: {
      title: "Pricing Quiz",
      states: [
        { id: 1, question: "What’s your budget range?", options: ["<$100", "$100–$500", "$500+"], correct: "$100–$500" },
        { id: 2, question: "How many users will need access?", options: ["1", "2–10", "10+"], correct: "2–10" },
        { id: 3, question: "Do you prefer monthly or yearly billing?", options: ["Monthly", "Yearly"], correct: "Yearly" },
        { id: 4, question: "Would you like a free trial?", options: ["Yes", "No"], correct: "Yes" }
      ]
    }
  }
};
