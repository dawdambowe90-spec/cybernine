
/**
 * Knowledge Collector (P5.2)
 * 
 * RESPONSIBILITY:
 * - Fetch knowledge from CognitiveDB based on active domains.
 * - Categorize knowledge (Definitions vs Rules vs Procedures).
 * - Filter by relevance to query (keyword matching).
 */

import { KnowledgeTypes } from '../knowledge/schema.js';

export class KnowledgeCollector {
  constructor(memoryManager) {
    this.memory = memoryManager;
  }

  /**
   * Collect relevant knowledge for a query.
   * @param {Array<string>} domains 
   * @param {string} query 
   * @returns {Object} Structured knowledge bundle
   */
  async collect(domains, query) {
    console.log(`[KnowledgeCollector] Collecting from domains: ${domains.join(', ')}`);
    
    const bundle = {
      definitions: [],
      rules: [],
      procedures: [],
      formulas: [],
      matrices: [],
      cases: []
    };

    const normalize = (str) => str.toLowerCase();
    const queryTokens = normalize(query).split(/\s+/).filter(t => t.length > 3);

    for (const domain of domains) {
      const items = await this.memory.searchKnowledge(domain);
      
      for (const item of items) {
        // Relevance Check: Key match, Tag match, or Content match
        // Core items are always included if domain matches.
        const isRelevant = 
          item.core ||
          queryTokens.some(token => 
            normalize(item.id).includes(token) || 
            (item.term && normalize(item.term).includes(token)) ||
            (item.tags && item.tags.some(t => normalize(t).includes(token)))
          );

        if (isRelevant) {
          switch (item.type) {
            case KnowledgeTypes.DEFINITION:
              bundle.definitions.push(item);
              break;
            case KnowledgeTypes.RULE:
              bundle.rules.push(item);
              break;
            case KnowledgeTypes.PROCEDURE:
              bundle.procedures.push(item);
              break;
            case KnowledgeTypes.FORMULA:
              bundle.formulas.push(item);
              break;
            case KnowledgeTypes.DECISION_MATRIX:
              bundle.matrices.push(item);
              break;
            case KnowledgeTypes.CASE_LOGIC:
              bundle.cases.push(item);
              break;
          }
        }
      }
    }

    console.log(`[KnowledgeCollector] Collected: ${bundle.definitions.length} defs, ${bundle.rules.length} rules, ${bundle.procedures.length} procs.`);
    return bundle;
  }
}
