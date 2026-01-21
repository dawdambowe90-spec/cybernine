// ==========================================
// CYBERNINE NPLA — LEARNING ENGINE
// ==========================================

/**
 * Learning Engine
 * Adapts to user through deterministic rule adjustment.
 * NOT neural training - preference learning and correction tracking.
 */

export class LearningEngine {
  constructor(memoryManager) {
    this.memory = memoryManager;
    this.preferences = new Map();
    this.corrections = new Map();
  }

  /**
   * Record user correction
   */
  async recordCorrection(topic, userVersion, systemVersion, confidence) {
    const correction = {
      topic,
      userVersion,
      systemVersion,
      confidence,
      timestamp: Date.now()
    };

    await this.memory.recordLearning('correction', correction);

    // Update internal tracking
    if (!this.corrections.has(topic)) {
      this.corrections.set(topic, []);
    }
    this.corrections.get(topic).push(correction);

    // Adjust confidence for this topic
    await this.adjustConfidence(topic, -0.2);
  }

  /**
   * Record user preference
   */
  async recordPreference(type, value, weight = 0.1) {
    const preference = {
      type,
      value,
      weight,
      timestamp: Date.now()
    };

    await this.memory.recordLearning('preference', preference);

    // Update internal tracking
    const current = this.preferences.get(type) || 0;
    this.preferences.set(type, current + weight);
  }

  /**
   * Get user preferences
   */
  getPreferences() {
    return Object.fromEntries(this.preferences);
  }

  /**
   * Adjust confidence for a topic
   */
  async adjustConfidence(topic, delta) {
    const knowledge = await this.memory.getKnowledge(topic);
    if (knowledge) {
      knowledge.confidence = Math.max(0, Math.min(1, knowledge.confidence + delta));
      await this.memory.saveKnowledge(topic, knowledge);
    }
  }

  /**
   * Learn from conversation patterns
   */
  async analyzeConversation(conversation) {
    // Analyze conversation for patterns
    const { turns } = conversation;

    for (const turn of turns) {
      // Check if user asked for examples
      if (turn.user.toLowerCase().includes('example')) {
        await this.recordPreference('wants_examples', 1, 0.05);
      }

      // Check if user asked for clarification
      if (turn.user.toLowerCase().includes('clarify') || 
          turn.user.toLowerCase().includes('explain more')) {
        await this.recordPreference('needs_detail', 1, 0.05);
      }

      // Check for topic frequency
      if (turn.intent) {
        const topicKey = `topic_${turn.intent}`;
        await this.recordPreference(topicKey, 1, 0.02);
      }
    }
  }

  /**
   * Get learning insights
   */
  async getInsights() {
    const corrections = await this.memory.getLearningData('correction', 20);
    const preferences = await this.memory.getLearningData('preference', 50);

    return {
      totalCorrections: corrections.length,
      recentCorrections: corrections.slice(-5),
      topPreferences: this.getTopPreferences(preferences, 5),
      learningRate: this.calculateLearningRate(corrections)
    };
  }

  /**
   * Get top preferences
   */
  getTopPreferences(preferences, limit) {
    const aggregated = new Map();

    for (const pref of preferences) {
      const key = pref.data.type;
      const current = aggregated.get(key) || 0;
      aggregated.set(key, current + pref.data.weight);
    }

    return Array.from(aggregated.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([type, weight]) => ({ type, weight }));
  }

  /**
   * Calculate learning rate
   */
  calculateLearningRate(corrections) {
    if (corrections.length < 2) return 0;

    const recent = corrections.slice(-10);
    const timeSpan = recent[recent.length - 1].timestamp - recent[0].timestamp;
    const rate = recent.length / (timeSpan / (1000 * 60 * 60 * 24)); // per day

    return rate;
  }
}
