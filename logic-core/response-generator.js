// ==========================================
// CYBERNINE NPLA — RESPONSE GENERATOR
// ==========================================

/**
 * Response Generator
 * Assembles responses from templates - NOT generation.
 * Creates LLM-like responses using adaptive templates.
 */

export class ResponseGenerator {
  constructor() {
    this.templates = this.loadTemplates();
  }

  /**
   * Generate response from reasoning result
   * @param {Object} reasoningResult - Output from reasoning engine
   * @param {string} intent - Detected intent
   * @param {Object} context - User context and preferences
   * @returns {string} Assembled response
   */
  generate(reasoningResult, intent, context = {}) {
    const { response, confidence, metadata } = reasoningResult;

    // Handle low confidence
    if (confidence < 0.5) {
      // BEST EFFORT FALLBACK: If we have a response, show it with a disclaimer
      if (response && response.length > 5) {
         return this.getConfidencePhrase('low', context) + "\n\n" + response;
      }
      return this.generateUncertaintyResponse(intent, context);
    }

    // Find matching template
    const template = this.findTemplate(intent, context);
    
    if (!template) {
      return response || "I understand your question, but I need more context to provide a clear answer.";
    }

    // Assemble response
    return this.assembleResponse(template, response, confidence, context);
  }

  /**
   * Find appropriate template
   */
  findTemplate(intent, context) {
    const candidates = this.templates.filter(t => t.intent === intent);
    
    if (candidates.length === 0) return null;

    // Find best match based on context
    for (const template of candidates) {
      if (this.matchesCondition(template.condition, context)) {
        return template;
      }
    }

    return candidates[0]; // Fallback to first
  }

  /**
   * Assemble response from template
   */
  assembleResponse(template, content, confidence, context) {
    const parts = [];

    for (const section of template.structure) {
      if (section === '{content}') {
        parts.push(content);
      } else if (section === '{confidence_note}') {
        if (confidence >= 0.8) {
          parts.push(this.getConfidencePhrase('high', context));
        } else if (confidence >= 0.65) {
          parts.push(this.getConfidencePhrase('medium', context));
        } else {
           parts.push(this.getConfidencePhrase('low', context));
        }
      } else if (section === '{thinking}') {
        if (context.showThinking) {
          parts.push("Let me think through this carefully...");
        }
      } else {
        // Static template text
        parts.push(section);
      }
    }

    return parts.filter(p => p).join('\n\n');
  }

  /**
   * Generate response for uncertain situations
   */
  generateUncertaintyResponse(intent, context) {
    const phrases = [
      "I'm not fully confident about this. Let me verify the information.",
      "I want to make sure I give you accurate information. Give me a moment to confirm.",
      "I have some knowledge about this, but I'd like to verify it first."
    ];

    const index = Math.floor(Math.random() * phrases.length);
    return phrases[index];
  }

  /**
   * Get confidence phrase
   */
  getConfidencePhrase(level, context) {
    const phrases = {
      high: [
        "I'm confident this is accurate.",
        "This is well-established knowledge.",
        "I've verified this to be correct."
      ],
      medium: [
        "Based on my understanding, this should be accurate.",
        "This aligns with standard knowledge.",
        "I believe this is correct."
      ],
      low: [
         "I'm not 100% sure, but here is what I found:",
         "This matches my database, though I haven't fully verified it:",
         "Here is the likely answer, based on available data:"
      ]
    };

    const options = phrases[level] || [];
    if (options.length === 0) return '';

    const index = Math.floor(Math.random() * options.length);
    return options[index];
  }

  /**
   * Check if template condition matches context
   */
  matchesCondition(condition, context) {
    if (!condition) return true;

    // Simple condition matching
    // TODO: Implement full expression evaluator
    if (condition.userLevel && context.userLevel !== condition.userLevel) {
      return false;
    }

    if (condition.domain && context.domain !== condition.domain) {
      return false;
    }

    return true;
  }

  /**
   * Load response templates
   * In production, loads from data/templates.json
   */
  loadTemplates() {
    return [
      {
        intent: 'definition_lookup',
        condition: null,
        structure: [
           '{content}',
           '{confidence_note}'
        ]
      },
      {
        intent: 'explain_concept',
        condition: { userLevel: 'Grade 12' },
        structure: [
          '{thinking}',
          'Let me break this down clearly.',
          '{content}',
          '{confidence_note}'
        ]
      },
      {
        intent: 'solve_problem',
        condition: null,
        structure: [
          'Here\'s how to solve this:',
          '{content}',
          '{confidence_note}'
        ]
      },
      {
        intent: 'compare_concepts',
        condition: null,
        structure: [
          'Let me compare these for you.',
          '{content}',
          'Does this distinction make sense?'
        ]
      },
      {
        intent: 'provide_example',
        condition: null,
        structure: [
          'Here\'s a practical example:',
          '{content}',
          '{confidence_note}'
        ]
      },
      {
        intent: 'identity',
        condition: null,
        structure: [
           '{content}'
        ]
      },
      {
        intent: 'capabilities',
        condition: null,
        structure: [
           '{content}'
        ]
      },
      {
        intent: 'web_search',
        condition: null,
        structure: [
           'Searching the web for information...',
           '{content}' // LogicCore will replace this with findings
        ]
      },
      {
        intent: 'greeting',
        condition: null,
        structure: [
          'Hello. How can I help you today?'
        ]
      },
      {
        intent: 'clarify_request',
        condition: null,
        structure: [
          'I want to make sure I understand correctly.',
          'Are you asking for:',
          '{content}'
        ]
      }
    ];
  }
}
