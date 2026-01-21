
/**
 * Fact Extractor for CyberNine NPLA
 * 
 * RESPONSIBILITY:
 * - Parse raw text from WebRetriever into structured extraction objects.
 * - Use deterministic Regex/Rules (NO AI) to identify:
 *    1. Definitions (X is Y)
 *    2. Specifications (Key: Value)
 *    3. Logic Rules (If X, then Y)
 *    4. Relationships (X affects Y)
 * - Assign confidence scores based on extraction clarity.
 */

export class FactExtractor {
  
  /**
   * Main method to extract facts from a WebRetriever result.
   * 
   * @param {object} retrievalResult - The JSON object from WebRetriever.
   * @returns {Array<object>} - Array of raw extraction objects.
   */
  static extract(retrievalResult) {
    if (!retrievalResult || !retrievalResult.success) {
      return [];
    }

    const extractions = [];
    const source = retrievalResult.source; // e.g., 'wikipedia'
    const topic = retrievalResult.title;
    const text = retrievalResult.extract; // Main content
    const fullText = (retrievalResult.description ? retrievalResult.description + '. ' : '') + text;
    const timestamp = Date.now();

    console.log(`[FactExtractor] Extracting facts for "${topic}"`);

    // 1. SPLIT INTO SENTENCES
    const sentences = fullText.match(/[^.!?]+[.!?]+/g) || [fullText];

    sentences.forEach((sentence, index) => {
      const cleanSentence = sentence.trim();
      if (!cleanSentence) return;

      // A. RULE EXTRACTION (If... Then...)
      // Matches: "If [condition], [result]."
      const ruleMatch = cleanSentence.match(/\b(if|when)\s+([^,]+),\s+(then\s+)?([^.]+)/i);
      if (ruleMatch) {
         extractions.push({
           type: 'rule',
           entity: topic,
           if: [ruleMatch[2].trim()], // Condition
           then: ruleMatch[4].trim(), // Result
           confidence: 0.75, // Good confidence for explicit structure
           source: source,
           originalText: cleanSentence
         });
         return; // Don't double-classify as a fact if it's a rule
      }
      
      // B. SPECIFICATION EXTRACTION (Key: Value)
      // Matches: "RAM: 8GB" or "Processor is Intel i5"
      // Focusing on tech keywords for MVP
      const specKeywords = ['RAM', 'Memory', 'Processor', 'CPU', 'Storage', 'Battery', 'Screen', 'Display', 'GPU', 'Graphics'];
      const specRegex = new RegExp(`\\b(${specKeywords.join('|')})\\s*(:|is|-)\\s*([^.,;]+)`, 'i');
      const specMatch = cleanSentence.match(specRegex);
      
      if (specMatch) {
        extractions.push({
          type: 'spec',
          entity: topic,
          attribute: specMatch[1].trim(), // e.g. "RAM"
          value: specMatch[3].trim(), // e.g. "8GB"
          confidence: 0.85,
          source: source,
          originalText: cleanSentence
        });
      }

      // C. DEFINITION EXTRACTION (X is a Y)
      // First sentence is prioritized for definition
      const defMatch = cleanSentence.match(/^([^ ]+( [^ ]+){0,3}) (is|are)( a| an| the)? ([^.]+)/i);
      if (index === 0 && defMatch) {
        extractions.push({
          type: 'definition',
          entity: topic,
          term: topic,
          value: cleanSentence,
          confidence: 0.9,
          source: source,
          originalText: cleanSentence
        });
      } else if (index === 0) {
          // Fallback definition if first sentence
          extractions.push({
            type: 'definition',
            entity: topic,
            term: topic,
            value: cleanSentence,
            confidence: 0.8,
            source: source,
            originalText: cleanSentence
          });
      } else {
        // D. GENERAL FACT (Fallback)
        // Store interesting sentences as generic facts
        if (cleanSentence.length > 20 && cleanSentence.length < 200) {
            extractions.push({
              type: 'fact',
              entity: topic,
              value: cleanSentence,
              confidence: 0.5,
              source: source,
              originalText: cleanSentence
            });
        }
      }
    });

    console.log(`[FactExtractor] Extracted ${extractions.length} items.`);
    return extractions;
  }
}
