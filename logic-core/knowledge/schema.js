
/**
 * CyberNine v2 - Universal Knowledge Schema
 * 
 * Defines the strict types and structures for the "70x Better" reasoning engine.
 * Supports Business, Science, Tech, and General Life logic.
 */

export const KnowledgeTypes = {
  DEFINITION: 'definition',
  RULE: 'rule',
  PROCEDURE: 'procedure',
  FORMULA: 'formula',
  EXAMPLE: 'example',
  RELATIONSHIP: 'relationship',
  DECISION_MATRIX: 'decision_matrix',
  CASE_LOGIC: 'case_logic'
};

/**
 * Validates a knowledge item against the v2 Schema.
 * @param {object} item 
 * @returns {boolean}
 */
export function validateSchema(item) {
  if (!item.id || !item.type || !item.domain) return false;

  switch (item.type) {
    case KnowledgeTypes.DEFINITION:
      return !!(item.term && item.content);
    
    case KnowledgeTypes.RULE:
      // Must have conditions (IF) and outcome (THEN)
      return !!(item.if && Array.isArray(item.if) && item.then);
    
    case KnowledgeTypes.PROCEDURE:
      // Must have ordered steps
      return !!(item.steps && Array.isArray(item.steps));
    
    case KnowledgeTypes.FORMULA:
      // Must have a mathematical expression
      return !!(item.expression);
    
    case KnowledgeTypes.RELATIONSHIP:
      // Must verify a link between concepts
      return !!(item.from && item.to && item.relation);
      
    case KnowledgeTypes.DECISION_MATRIX:
      // Must have criteria and options
      return !!(item.criteria && item.options);
      
    case KnowledgeTypes.CASE_LOGIC:
      // Must describe a situation and potential paths
      return !!(item.situation && (item.paths || item.options));

    default:
      return true; // Allow flexible types like 'example'
  }
}

/**
 * Knowledge Graph Schema Documentation
 * 
 * 1. DEFINITION: Base atomic knowledge.
 * {
 *   id: "def_cpu",
 *   type: "definition",
 *   domain: "computer_science",
 *   term: "Central Processing Unit (CPU)",
 *   content: "The primary component of a computer that acts as its 'brain'...",
 *   tags: ["hardware", "core"]
 * }
 * 
 * 2. RULE: Logic for inference.
 * {
 *   id: "rule_ram_tabs",
 *   type: "rule",
 *   domain: "tech_troubleshooting",
 *   if: ["browser_tabs > 20", "ram < 8GB"],
 *   then: "system_lag_likely",
 *   probability: 0.9
 * }
 * 
 * 3. PROCEDURE: How to do things.
 * {
 *   id: "proc_clean_install",
 *   type: "procedure",
 *   domain: "tech_support",
 *   term: "Clean Windows Install",
 *   steps: ["Backup data", "Create bootable USB", "Boot from USB", "Format drive"]
 * }
 * 
 * 4. FORMULA: Quantitative reasoning.
 * {
 *   id: "formula_roi",
 *   type: "formula",
 *   domain: "business",
 *   expression: "ROI = (Net Profit / Cost of Investment) * 100"
 * }
 * 
 * 5. DECISION MATRIX: Weighted choice logic.
 * {
 *   id: "matrix_laptop_choice",
 *   type: "decision_matrix",
 *   domain: "consumer_tech",
 *   criteria: { "portability": 0.4, "performance": 0.6 },
 *   options: [ ... ]
 * }
 */
