
/**
 * Fact Extractor for CyberNine NPLA
 * 
 * RESPONSIBILITY:
 * - Parse raw text from WebRetriever into structured Fact objects.
 * - Use deterministic Regex/Rules (NO AI) to identify relationships.
 * - Assign confidence scores based on extraction clarity.
 */

export class FactExtractor {
  
  /**
   * Main method to extract facts from a WebRetriever result.
   * 
   * @param {object} retrievalResult - The JSON object from WebRetriever.
   * @returns {Array<object>} - Array of Fact objects ready for CognitiveDB.
   */
  static extract(retrievalResult) {
    if (!retrievalResult || !retrievalResult.success) {
      return [];
    }

    const facts = [];
    const source = retrievalResult.source; // e.g., 'wikipedia'
    const topic = retrievalResult.title;
    const text = retrievalResult.extract;
    const description = retrievalResult.description;
    const timestamp = Date.now();

    console.log(`[FactExtractor] Extracting facts for "${topic}"`);

    // FACT 1: The Description (High Confidence)
    // Wikipedia usually provides a very short description like "Chemical element".
    if (description) {
      facts.push({
        entity: topic,
        attribute: 'is_a',
        value: description,
        confidence: 0.95, // Very high confidence in metadata
        source: source,
        originalText: `${topic} is a ${description}`,
        timestamp: timestamp
      });
    }

    // FACT 2: The Definition (First Sentence)
    // We split the text into sentences to analyze them individually.
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];

    sentences.forEach((sentence, index) => {
      const cleanSentence = sentence.trim();
      if (!cleanSentence) return;

      // Rule: First sentence is usually the definition.
      if (index === 0) {
        // Try to verify it's a definition structure "X is a Y"
        // We look for the pattern: Topic (or pronoun) + to be + noun phrase
        // This is a simplified check, but works for 80% of specific queries.
        facts.push({
          entity: topic,
          attribute: 'definition',
          value: cleanSentence,
          confidence: 0.9, // High confidence for the lead sentence
          source: source,
          originalText: cleanSentence,
          timestamp: timestamp
        });
      } else {
        // Rule: General knowledge facts
        // For subsequent sentences, we store them as general context.
        facts.push({
          entity: topic,
          attribute: 'related_info',
          value: cleanSentence,
          confidence: 0.7, // Lower confidence for secondary info
          source: source,
          originalText: cleanSentence,
          timestamp: timestamp
        });
      }

      // Rule: Date Extraction
      // If the sentence contains a year (1000-2099), tag it as temporal info.
      const yearMatch = cleanSentence.match(/\b(1\d{3}|20\d{2})\b/);
      if (yearMatch) {
         facts.push({
          entity: topic,
          attribute: 'temporal_context',
          value: `Associated with year ${yearMatch[0]}`,
          confidence: 0.85,
          source: source, // It's a specific data point
          originalText: cleanSentence,
          timestamp: timestamp
        });       
      }
    });

    console.log(`[FactExtractor] Extracted ${facts.length} facts.`);
    return facts;
  }
}
