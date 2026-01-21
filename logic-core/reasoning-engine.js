// ==========================================
// CYBERNINE NPLA — REASONING ENGINE (V2)
// ==========================================

import { DomainRouter } from './reasoning/domain-router.js';
import { KnowledgeCollector } from './reasoning/knowledge-collector.js';
import { InferenceEngine } from './reasoning/inference-engine.js';
import { ValidationEngine } from './reasoning/validation-engine.js';
import { ExplanationEngine } from './reasoning/explanation-engine.js';

/**
 * Advanced Reasoning Engine (Phase 5 Orchestrator)
 * 
 * Coordinates the 5-step reasoning pipeline:
 * 1. Router: Identifies domains.
 * 2. Collector: Fetches definitions/rules.
 * 3. Inference: Applies logic to facts.
 * 4. Validation: Checks consistency.
 * 5. Explanation: Formats output.
 */

export class ReasoningEngine {
  constructor(memoryManager) {
    this.memory = memoryManager;
    
    // Initialize P5 Sub-modules
    this.router = new DomainRouter();
    this.collector = new KnowledgeCollector(memoryManager);
    this.inference = new InferenceEngine();
    this.validator = new ValidationEngine();
    this.explainer = new ExplanationEngine();
  }

  /**
   * Process a query and generate a response
   * @param {string} intent - Detected intent
   * @param {string} query - User query
   * @param {Object} context - Conversation context
   * @returns {Object} {response, confidence, sources}
   */
  async process(intent, query, context = {}) {
    console.log(`[Reasoning V2] Processing intent: ${intent}`);

    // Step 1: Route to Domains
    const domains = this.router.route(query, context);
    console.log(`[Reasoning V2] Active Domains:`, domains);

    // Step 2: Collect Knowledge
    const knowledgeBundle = await this.collector.collect(domains, query);

    // Step 3: Prepare Context Facts
    // Extract simple facts from query for the inference engine
    // (In V3, this comes from a dedicated Fact Extractor on the query)
    const contextFacts = this._extractQueryFacts(query);

    // Step 4: Run Inference
    const inferences = this.inference.infer(knowledgeBundle, contextFacts);

    // Step 5: Validate
    const validation = this.validator.validate(inferences);
    
    if (!validation.isValid) {
      console.log('[Reasoning V2] Validation failed:', validation.reason);
      return {
        response: null,
        confidence: 0.1,
        sources: [],
        needsVerification: true
      };
    }

    // Step 6: Explain
    const finalResponse = this.explainer.explain(inferences);

    return {
      response: finalResponse,
      confidence: 0.85, // High confidence for logic-derived answers
      sources: activeRulesToSources(inferences.activeRules),
      needsVerification: false,
      metadata: {
        domains,
        logicTrace: inferences.explanations
      }
    };
  }

  /**
   * Helper to extract temporary facts from query string
   * E.g. "budget is low" -> { budget: 'low' }
   */
  _extractQueryFacts(query) {
    const facts = {};
    const tokens = query.toLowerCase().split(/\s+/);
    
    // Very basic key-value heuristic for MVP
    // "RAM 8GB" -> { ram: '8gb' }
    if (query.match(/ram/i)) {
      const match = query.match(/(\d+)gb/i);
      if (match) facts['ram'] = match[0];
    }
    
    return facts;
  }
}

function activeRulesToSources(rules) {
  if (!rules) return [];
  return rules.map(r => ({ type: 'rule', name: r.id }));
}

