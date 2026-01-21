// ==========================================
// CYBERNINE NPLA — INTENT CLASSIFIER
// ==========================================

/**
 * Intent Classifier
 * Determines user intent using keyword matching, pattern recognition, and context.
 * NO neural networks - pure deterministic logic.
 */

export class IntentClassifier {
  constructor() {
    this.intents = this.loadIntents();
  }

  /**
   * Classify user input into intent(s)
   * @param {string} input - User message
   * @param {Object} context - Conversation context
   * @returns {Array} Sorted array of {intent, confidence}
   */
  classify(input, context = {}) {
    const normalized = input.toLowerCase().trim();
    const scores = [];

    for (const intent of this.intents) {
      let score = 0;

      // Pattern matching
      for (const pattern of intent.patterns) {
        if (pattern.test(normalized)) {
          score += 0.4;
          break;
        }
      }

      // Keyword matching
      const keywordMatches = intent.keywords.filter(kw => 
        normalized.includes(kw.toLowerCase())
      );
      score += (keywordMatches.length / intent.keywords.length) * 0.3;

      // Context boost
      if (context.lastIntent === intent.name) {
        score += intent.contextBoost || 0.1;
      }

      // Domain match
      if (context.domain && intent.domains?.includes(context.domain)) {
        score += 0.2;
      }

      if (score > 0) {
        scores.push({
          intent: intent.name,
          confidence: Math.min(score, 1.0),
          metadata: intent.metadata || {}
        });
      }
    }

    // Sort by confidence
    scores.sort((a, b) => b.confidence - a.confidence);

    // Handle ambiguity
    if (scores.length >= 2 && Math.abs(scores[0].confidence - scores[1].confidence) < 0.1) {
      return [{
        intent: 'clarify_request',
        confidence: 0.9,
        metadata: { ambiguous: [scores[0].intent, scores[1].intent] }
      }];
    }

    return scores.length > 0 ? scores : [{
      intent: 'unknown',
      confidence: 0.5,
      metadata: {}
    }];
  }

  /**
   * Load intent definitions
   * In production, this would load from data/intents.json
   */
  loadIntents() {
    return [
      {
        name: 'explain_concept',
        patterns: [
          /^(what|explain|how does|why|define) .+ (work|mean|happen|is)/i,
          /^tell me about/i,
          /^can you explain/i
        ],
        keywords: ['explain', 'what', 'how', 'why', 'define', 'mean', 'tell'],
        domains: ['physics', 'chemistry', 'biology', 'math', 'programming'],
        contextBoost: 0.15,
        metadata: { requiresDepth: true }
      },
      {
        name: 'solve_problem',
        patterns: [
          /^solve/i,
          /^calculate/i,
          /^find (the )?(value|answer|solution)/i,
          /^what is \d+/i
        ],
        keywords: ['solve', 'calculate', 'compute', 'find', 'answer'],
        domains: ['math', 'physics', 'chemistry'],
        contextBoost: 0.1,
        metadata: { requiresMath: true }
      },
      {
        name: 'definition_lookup',
        patterns: [
            /^(what is|define|meaning of) (.+)/i,
            /^(.+) definition$/i
        ],
        keywords: ['what', 'define', 'meaning'],
        domains: ['all'],
        contextBoost: 0.3, // High boost for lookup
        metadata: { isSimple: true }
      },
      {
        name: 'compare_concepts',
        patterns: [
          /^(what|how) .+ (difference|similar|compare)/i,
          /^compare .+ (with|and|to)/i,
          /^.+ vs .+/i
        ],
        keywords: ['compare', 'difference', 'similar', 'versus', 'vs'],
        domains: ['all'],
        contextBoost: 0.1,
        metadata: { requiresMultiple: true }
      },
      {
        name: 'provide_example',
        patterns: [
          /^(give|show|provide) .+ example/i,
          /^example of/i,
          /^can you show/i
        ],
        keywords: ['example', 'show', 'demonstrate', 'instance'],
        domains: ['all'],
        contextBoost: 0.2,
        metadata: { prefersPractical: true }
      },
      {
        name: 'clarify_request',
        patterns: [
          /^(what do you mean|i don't understand|clarify|huh)/i
        ],
        keywords: ['clarify', 'confused', 'unclear', 'what'],
        domains: ['all'],
        contextBoost: 0.3,
        metadata: { isFollowUp: true }
      },
      {
        name: 'identity',
        patterns: [
            /^(who|what) are you/i,
            /^what is your name/i,
            /^identify yourself/i
        ],
        keywords: ['who', 'you', 'identity', 'name'],
        domains: ['meta'],
        contextBoost: 0.5,
        metadata: { isMeta: true }
      },
      {
        name: 'capabilities',
        patterns: [
            /^what can you do/i,
            /^help/i,
            /^features/i
        ],
        keywords: ['help', 'capabilities', 'features', 'do'],
        domains: ['meta'],
        contextBoost: 0.3,
        metadata: { isMeta: true }
      },
      {
        name: 'web_search',
        patterns: [
            /^(search|find|google|look up) (.+)/i
        ],
        keywords: ['search', 'web', 'internet', 'online'],
        domains: ['all'],
        contextBoost: 0.4,
        metadata: { requiresWeb: true }
      },
      {
        name: 'greeting',
        patterns: [
          /^(hi|hello|hey|greetings|good (morning|afternoon|evening))/i
        ],
        keywords: ['hi', 'hello', 'hey', 'greetings'],
        domains: ['all'],
        contextBoost: 0.0,
        metadata: { isSmallTalk: true }
      },
      {
        name: 'unknown',
        patterns: [],
        keywords: [],
        domains: ['all'],
        contextBoost: 0.0,
        metadata: { fallback: true }
      }
    ];
  }
}
