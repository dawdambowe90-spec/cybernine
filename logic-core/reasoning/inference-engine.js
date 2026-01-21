
/**
 * Inference Engine (P5.3 + Advanced Modular B)
 * 
 * RESPONSIBILITY:
 * - Combine Definition, Rule, Formula, and Case logic.
 * - Delegate to MathEngine and CaseLogicEngine.
 * - Evaluate IF-THEN conditions.
 * - Generate comprehensive conclusions.
 */

import { MathEngine } from './math-engine.js';
import { CaseLogicEngine } from './case-logic-engine.js';

export class InferenceEngine {
  constructor() {
    this.mathEngine = new MathEngine();
    this.caseEngine = new CaseLogicEngine();
  }
  
  /**
   * Run inference on the knowledge bundle.
   * @param {Object} bundle - Collected knowledge rules, defs, formulas, cases
   * @param {Object} contextFacts - Dictionary of known facts
   * @returns {Object} { conclusions: [], explanations: [] }
   */
  infer(bundle, contextFacts) {
    console.log('[InferenceEngine] Running inference...', contextFacts);

    const conclusions = [];
    const explanations = [];
    const activeRules = [];

    // 1. Evaluate Decision Rules
    for (const rule of bundle.rules) {
      if (this._evaluateConditions(rule.if, contextFacts)) {
        conclusions.push(rule.then);
        activeRules.push(rule);
        explanations.push(`(Rule) Because ${rule.if.join(' AND ')}, we conclude: ${rule.then}`);
      }
    }

    // 2. Evaluate Formulas (MathEngine)
    for (const formula of bundle.formulas) {
       // Check if we have the variables required (simple heuristic)
       // Formula: "Profit = Revenue - Cost"
       // We try to evaluate it.
       const result = this.mathEngine.evaluate(formula.expression, contextFacts);
       if (result.success) {
           conclusions.push(`${formula.term}: ${result.result}`);
           explanations.push(`(Math) Calculated ${formula.term}:`);
           result.steps.forEach(step => explanations.push(`  - ${step}`));
       }
    }

    // 3. Evaluate Cases (CaseLogicEngine)
    for (const caseObj of bundle.cases) {
       // Only evaluate if context matches situation triggers (optional, skipping for MVP)
       const decision = this.caseEngine.evaluate(caseObj, contextFacts);
       conclusions.push(`Decision for "${caseObj.situation}": ${decision.chosenOption} (Score: ${decision.score.toFixed(2)})`);
       explanations.push(`(Case Logic) Analyzed "${caseObj.situation}":`);
       decision.reasoning.forEach(step => explanations.push(`  - ${step}`));
    }

    // 4. Add Relevant Definitions directly
    for (const def of bundle.definitions) {
        conclusions.push(`Definition: ${def.content}`);
    }

    return {
      conclusions,
      activeRules,
      explanations
    };
  }

  /**
   * Evaluate a list of conditions (AND logic)
   */
  _evaluateConditions(conditions, facts) {
    if (!conditions || conditions.length === 0) return true;

    return conditions.every(condition => {
      const match = condition.match(/^([a-zA-Z0-9_]+)\s*(>|<|=|includes)\s*(.+)$/i);
      if (!match) return !!facts[condition]; 

      const key = match[1].trim().toLowerCase();
      const operator = match[2].trim();
      const targetValue = match[3].trim();
      
      const actualValue = facts[key] || facts[key.replace(/_/g, ' ')];

      if (actualValue === undefined) return false;

      return this._compare(actualValue, operator, targetValue);
    });
  }

  _compare(actual, operator, target) {
    const numActual = parseFloat(actual.replace(/[^0-9.]/g, ''));
    const numTarget = parseFloat(target.replace(/[^0-9.]/g, ''));
    
    const isNumeric = !isNaN(numActual) && !isNaN(numTarget);

    switch (operator) {
      case '>': return isNumeric && numActual > numTarget;
      case '<': return isNumeric && numActual < numTarget;
      case '=': return actual.toLowerCase() == target.toLowerCase();
      case 'includes': return actual.toLowerCase().includes(target.toLowerCase());
      default: return false;
    }
  }
}
