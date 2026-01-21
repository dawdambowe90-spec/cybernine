
/**
 * Math Engine (Option B - Advanced Modular)
 * 
 * RESPONSIBILITY:
 * - Safely parse and evaluate mathematical expressions from strings.
 * - Support variables (context), PEMDAS, and basic arithmetic.
 * - Provide step-by-step reasoning for the calculation.
 */

export class MathEngine {
  
  /**
   * Evaluate a formula against a context
   * @param {string} expression - e.g. "Revenue - Cost"
   * @param {Object} context - e.g. { revenue: 1000, cost: 800 }
   * @returns {Object} { result: number, steps: string[] }
   */
  evaluate(expression, context) {
    try {
      // 1. Tokenize & resolved variables
      const { tokens, steps } = this._tokenizeAndResolve(expression, context);
      
      // 2. Convert to RPN (Reverse Polish Notation) for PEMDAS
      const rpn = this._toRPN(tokens);
      
      // 3. Evaluate RPN
      const result = this._evaluateRPN(rpn);
      
      steps.push(`Calculated result: ${result}`);
      
      return {
        result,
        steps,
        success: true
      };
    } catch (error) {
      return {
        result: null,
        steps: [`Error calculating "${expression}": ${error.message}`],
        success: false
      };
    }
  }

  // --- PRIVATE HELPERS ---

  _tokenizeAndResolve(expr, context) {
    const steps = [];
    // Split by operators but keep them
    // Matches: numbers, words (variables), operators, parens
    const rawTokens = expr.toLowerCase().match(/([a-z0-9_.]+|[+\-*/()])/g) || [];
    
    const resolvedTokens = rawTokens.map(token => {
      // If operator or number, return as is
      if (['+', '-', '*', '/', '(', ')'].includes(token)) return token;
      if (!isNaN(parseFloat(token))) return parseFloat(token);

      // It's a variable - resolve from context
      let val = context[token] || context[token.replace(/_/g, ' ')]; // fuzzy match
      
      // Try to clean string values (e.g. "$1,000" -> 1000)
      if (typeof val === 'string') {
        val = parseFloat(val.replace(/[^0-9.-]/g, ''));
      }

      if (val === undefined || val === null || isNaN(val)) {
        throw new Error(`Missing value for "${token}"`);
      }

      steps.push(`Resolved "${token}" to ${val}`);
      return val;
    });

    return { tokens: resolvedTokens, steps };
  }

  _toRPN(tokens) {
    const output = [];
    const stack = [];
    const precedence = { '*': 3, '/': 3, '+': 2, '-': 2, '(': 1 };

    for (const token of tokens) {
      if (typeof token === 'number') {
        output.push(token);
      } else if (token === '(') {
        stack.push(token);
      } else if (token === ')') {
        while (stack.length && stack[stack.length - 1] !== '(') {
          output.push(stack.pop());
        }
        stack.pop(); // Pop '('
      } else {
        // Operator
        while (
          stack.length &&
          precedence[stack[stack.length - 1]] >= precedence[token]
        ) {
          output.push(stack.pop());
        }
        stack.push(token);
      }
    }
    while (stack.length) output.push(stack.pop());
    return output;
  }

  _evaluateRPN(rpn) {
    const stack = [];
    for (const token of rpn) {
      if (typeof token === 'number') {
        stack.push(token);
      } else {
        const b = stack.pop();
        const a = stack.pop();
        switch (token) {
          case '+': stack.push(a + b); break;
          case '-': stack.push(a - b); break;
          case '*': stack.push(a * b); break;
          case '/': stack.push(a / b); break;
        }
      }
    }
    return stack[0];
  }
}
