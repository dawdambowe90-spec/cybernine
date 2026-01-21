
/**
 * Domain Router (P5.1)
 * 
 * RESPONSIBILITY:
 * - Analyze user query and intent.
 * - Select relevant knowledge domains to query.
 * - Prioritize domains based on context.
 */

export class DomainRouter {
  constructor() {
    this.domainMap = this._buildDomainMap();
  }

  /**
   * Determine active domains for a query.
   * @param {string} query 
   * @param {object} context 
   * @returns {Array<string>} List of domain IDs
   */
  route(query, context) {
    const activeDomains = new Set();
    const normalizedQuery = query.toLowerCase();

    // 1. Check Context
    if (context.domain) {
      activeDomains.add(context.domain);
    }

    // 2. Keyword Matching
    for (const [domain, keywords] of Object.entries(this.domainMap)) {
      if (keywords.some(k => normalizedQuery.includes(k))) {
        activeDomains.add(domain);
      }
    }

    // 3. Fallback
    if (activeDomains.size === 0) {
      activeDomains.add('life'); // Default to general knowledge
    }

    // Always include Meta domain for learning patterns
    activeDomains.add('meta');

    return Array.from(activeDomains);
  }

  _buildDomainMap() {
    return {
      // Business Core
      'business_studies': ['business', 'production', 'industry', 'trade'],
      'accounting': ['profit', 'loss', 'balance sheet', 'asset', 'liability', 'cost', 'revenue', 'tax'],
      'economics': ['supply', 'demand', 'inflation', 'market', 'price', 'economy'],
      'marketing': ['advert', 'brand', 'customer', 'promotion', 'sales'],
      'management': ['leader', 'plan', 'control', 'organize', 'staff'],
      'entrepreneurship': ['startup', 'risk', 'innovate', 'idea', 'founder'],
      'finance': ['invest', 'capital', 'budget', 'interest', 'loan'],

      // Tech
      'consumer_tech': ['laptop', 'phone', 'computer', 'spec', 'ram', 'cpu', 'screen', 'battery', 'device', 'software', 'app'],
      'programming': ['code', 'python', 'javascript', 'loop', 'function', 'api'],
      'cybersecurity': ['hack', 'password', 'secure', 'virus', 'privacy'],

      // Science
      'physics': ['energy', 'force', 'atom', 'matter', 'gravity', 'motion'],
      'biology': ['cell', 'life', 'gene', 'plant', 'animal'],
      'chemistry': ['element', 'reaction', 'bond', 'acid', 'base'],

      // Life / General
      'life': ['how to', 'why', 'what is', 'help', 'tips'],
      'communication': ['write', 'email', 'letter', 'speak', 'present'],
      'ethics': ['right', 'wrong', 'moral', 'fair', 'good', 'bad'],
      
      // New Phase 6.5 Domains
      'entertainment': ['joke', 'funny', 'laugh', 'humor', 'comedy'],
      'general': ['fact', 'trivia', 'knowledge', 'curious', 'question', 'who', 'when', 'where', 'why', 'how']
    };
  }
}
