
/**
 * Web Retriever for CyberNine NPLA
 * 
 * RESPONSIBILITY:
 * - Fetch raw data from public, keyless APIs (Wikipedia).
 * - Handle network requests, timeouts, and errors.
 * - Return raw JSON/Text for the FactExtractor to parse.
 * 
 * CONSTRAINTS:
 * - NO API KEYS.
 * - NO LLM CALLS.
 * - STRICTLY FACTUAL SOURCES.
 */

export class WebRetriever {
  /**
   * Main entry point for retrieving information.
   * Routes the query to the appropriate source based on heuristics.
   * 
   * @param {string} query - The topic or question to search for.
   * @returns {Promise<object>} - Raw result structure.
   */
  static async search(query) {
    console.log(`[WebRetriever] Searching for: "${query}"`);

    // For now, we defaulting to Wikipedia for everything.
    // Future logic could route "weather" to OpenMeteo, etc.
    return this.fetchWikipediaSummary(query);
  }

  /**
   * Fetches a summary from Wikipedia's REST API.
   * Endpoint: https://en.wikipedia.org/api/rest_v1/page/summary/{topic}
   * 
   * @param {string} topic 
   * @returns {Promise<object>}
   */
  static async fetchWikipediaSummary(topic) {
    try {
      // Clean the topic for the URL
      const cleanTopic = topic.trim().replace(/\s+/g, '_');
      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTopic)}`;

      console.log(`[WebRetriever] Fetching from Wikipedia: ${url}`);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'CyberNine_NPLA/1.0 (Educational AI Research)' // Polite User-Agent
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
            console.warn(`[WebRetriever] Topic not found: ${topic}`);
            return { success: false, source: 'wikipedia', error: 'not_found' };
        }
        throw new Error(`Wikipedia API error: ${response.status}`);
      }

      const data = await response.json();

      // We only care about specific fields for the extractor
      return {
        success: true,
        source: 'wikipedia',
        title: data.title,
        description: data.description, // Short description (e.g., "Chemical element")
        extract: data.extract,       // The actual summary text
        thumbnail: data.thumbnail?.source, // Optional visual
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('[WebRetriever] Error fetching from Wikipedia:', error);
      return { 
        success: false, 
        source: 'wikipedia', 
        error: error.message 
      };
    }
  }
}
