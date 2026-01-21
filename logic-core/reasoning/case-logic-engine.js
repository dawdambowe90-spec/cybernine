
/**
 * Case Logic Engine (Option B - Advanced Modular)
 * 
 * RESPONSIBILITY:
 * - Evaluate complex business/life scenarios.
 * - Structure: Situation -> Problem -> Options -> Rules -> Decision.
 * - Score options based on weighted logic.
 * - Provide a reasoning trace for the chosen decision.
 */

export class CaseLogicEngine {
  
  /**
   * Evaluate a case scenario
   * @param {Object} caseObj - The case definition (options, impacts, rules)
   * @param {Object} context - Current context (budget, goals, risk_tolerance)
   * @returns {Object} { chosenOption, score, reasoning, allScores }
   */
  evaluate(caseObj, context) {
    console.log('[CaseEngine] Evaluating case:', caseObj.id);

    const scores = [];
    const reasoningTrace = [];

    // Iterate through all options
    for (const option of caseObj.options) {
      let score = 0.5; // Base score
      const optionReasoning = [`Option: "${option.label}" starts with base score 0.5`];

      // 1. Evaluate Impacts (Pre-defined pros/cons)
      if (option.impacts) {
        for (const impact of option.impacts) {
          // e.g. "high_cost" -> -0.2
          score += impact.weight;
          optionReasoning.push(`Impact: ${impact.description} (${impact.weight > 0 ? '+' : ''}${impact.weight})`);
        }
      }

      // 2. Evaluate Dynamic Rules against Context
      // e.g. If context.budget < 1000 AND option.cost > 1000 -> penalize
      if (caseObj.rules) {
        for (const rule of caseObj.rules) {
            // Check if rule applies to this option
            if (rule.targetOptionId && rule.targetOptionId !== option.id) continue;

            const matches = this._evaluateCondition(rule.if, context, option);
            if (matches) {
                score += rule.weight;
                optionReasoning.push(`Rule Match: ${rule.description} (${rule.weight > 0 ? '+' : ''}${rule.weight})`);
            }
        }
      }

      // Clamp score 0 to 1
      score = Math.min(Math.max(score, 0), 1);
      
      scores.push({
        id: option.id,
        label: option.label,
        score,
        reasoning: optionReasoning
      });
    }

    // 3. Select Winner
    scores.sort((a, b) => b.score - a.score);
    const winner = scores[0];

    return {
      chosenOption: winner.label,
      score: winner.score,
      reasoning: winner.reasoning,
      allScores: scores
    };
  }

  _evaluateCondition(conditionArray, context, option) {
    if (!conditionArray) return true;
    // Simple AND logic
    return conditionArray.every(cond => {
        // "budget < 1000"
        const match = cond.match(/([a-z_]+)\s*(>|<|=|includes)\s*(.+)/i);
        if (!match) return false;

        const key = match[1].toLowerCase();
        const op = match[2];
        const target = match[3];
        
        // Resolve value from Context OR Option properties
        const val = context[key] !== undefined ? context[key] : option[key];
        
        if (val === undefined) return false;

        return this._compare(val, op, target);
    });
  }

  _compare(actual, op, target) {
    const nActual = parseFloat(actual);
    const nTarget = parseFloat(target);
    const isNum = !isNaN(nActual) && !isNaN(nTarget);

    if (op === '>') return isNum && nActual > nTarget;
    if (op === '<') return isNum && nActual < nTarget;
    if (op === '=') return String(actual).toLowerCase() == String(target).toLowerCase();
    
    return false;
  }
}
