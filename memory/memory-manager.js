// ==========================================
// CYBERNINE NPLA — MEMORY MANAGER
// ==========================================

/**
 * Memory Manager
 * Handles persistent storage of Identity, Conversation, and Knowledge.
 * Uses IndexedDB for browser-based persistence.
 */

export class MemoryManager {
  constructor() {
    this.dbName = 'CyberNineNPLA';
    this.version = 1;
    this.db = null;
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Identity Store
        if (!db.objectStoreNames.contains('identity')) {
          db.createObjectStore('identity', { keyPath: 'key' });
        }

        // Conversation Memory Store
        if (!db.objectStoreNames.contains('conversations')) {
          const convStore = db.createObjectStore('conversations', { keyPath: 'id' });
          convStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Knowledge Graph Store
        if (!db.objectStoreNames.contains('knowledge')) {
          const knowledgeStore = db.createObjectStore('knowledge', { keyPath: 'key' });
          knowledgeStore.createIndex('domain', 'domain', { unique: false });
          knowledgeStore.createIndex('confidence', 'confidence', { unique: false });
        }

        // Learning Data Store (user corrections, preferences)
        if (!db.objectStoreNames.contains('learning')) {
          const learningStore = db.createObjectStore('learning', { keyPath: 'id', autoIncrement: true });
          learningStore.createIndex('type', 'type', { unique: false });
          learningStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  // ==========================================
  // IDENTITY MEMORY
  // ==========================================

  async getIdentity() {
    const tx = this.db.transaction(['identity'], 'readonly');
    const store = tx.objectStore('identity');
    const request = store.get('user_profile');

    return new Promise((resolve) => {
      request.onsuccess = () => resolve(request.result?.data || null);
      request.onerror = () => resolve(null);
    });
  }

  async saveIdentity(profile) {
    const tx = this.db.transaction(['identity'], 'readwrite');
    const store = tx.objectStore('identity');
    
    await store.put({
      key: 'user_profile',
      data: profile,
      lastUpdated: Date.now()
    });

    return new Promise((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  // ==========================================
  // CONVERSATION MEMORY
  // ==========================================

  async saveConversation(conversation) {
    const tx = this.db.transaction(['conversations'], 'readwrite');
    const store = tx.objectStore('conversations');
    
    await store.put({
      ...conversation,
      timestamp: Date.now()
    });

    return new Promise((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  async getConversation(id) {
    const tx = this.db.transaction(['conversations'], 'readonly');
    const store = tx.objectStore('conversations');
    const request = store.get(id);

    return new Promise((resolve) => {
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => resolve(null);
    });
  }

  async getRecentConversations(limit = 10) {
    const tx = this.db.transaction(['conversations'], 'readonly');
    const store = tx.objectStore('conversations');
    const index = store.index('timestamp');
    const request = index.getAll();

    return new Promise((resolve) => {
      request.onsuccess = () => {
        const results = request.result || [];
        resolve(results.reverse().slice(0, limit));
      };
      request.onerror = () => resolve([]);
    });
  }

  // ==========================================
  // KNOWLEDGE GRAPH
  // ==========================================

  async getKnowledge(key) {
    const tx = this.db.transaction(['knowledge'], 'readonly');
    const store = tx.objectStore('knowledge');
    const request = store.get(key);

    return new Promise((resolve) => {
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => resolve(null);
    });
  }

  async saveKnowledge(key, data) {
    const tx = this.db.transaction(['knowledge'], 'readwrite');
    const store = tx.objectStore('knowledge');
    
    await store.put({
      key: key,
      ...data,
      lastUpdated: Date.now()
    });

    return new Promise((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  async searchKnowledge(domain) {
    const tx = this.db.transaction(['knowledge'], 'readonly');
    const store = tx.objectStore('knowledge');
    const index = store.index('domain');
    const request = index.getAll(domain);

    return new Promise((resolve) => {
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
  }

  // ==========================================
  // LEARNING DATA
  // ==========================================

  async recordLearning(type, data) {
    const tx = this.db.transaction(['learning'], 'readwrite');
    const store = tx.objectStore('learning');
    
    await store.add({
      type: type,
      data: data,
      timestamp: Date.now()
    });

    return new Promise((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  async getLearningData(type, limit = 50) {
    const tx = this.db.transaction(['learning'], 'readonly');
    const store = tx.objectStore('learning');
    const index = store.index('type');
    const request = index.getAll(type);

    return new Promise((resolve) => {
      request.onsuccess = () => {
        const results = request.result || [];
        resolve(results.slice(-limit));
      };
      request.onerror = () => resolve([]);
    });
  }

  // ==========================================
  // INITIALIZATION HELPERS
  // ==========================================

  async initializeDefaultKnowledge() {
    // Seed with basic WASSCE knowledge
    const defaultKnowledge = [
      {
        key: 'physics:ohms_law',
        domain: 'physics',
        content: "Ohm's Law states that V = IR, where V is voltage, I is current, and R is resistance. This fundamental relationship shows that current is directly proportional to voltage and inversely proportional to resistance.",
        confidence: 0.95,
        sources: [{ type: 'core_knowledge', name: 'Physics Fundamentals' }],
        topics: ['electricity', 'circuits', 'voltage', 'current', 'resistance']
      },
      {
        key: 'math:quadratic_equation',
        domain: 'math',
        content: "The quadratic formula is x = (-b ± √(b² - 4ac)) / 2a. It solves equations of the form ax² + bx + c = 0.",
        confidence: 0.95,
        sources: [{ type: 'core_knowledge', name: 'Algebra' }],
        topics: ['algebra', 'equations', 'quadratic']
      },
      {
        key: 'programming:loops',
        domain: 'programming',
        content: "Loops allow you to repeat code. In Python, 'for' loops iterate over sequences, while 'while' loops continue until a condition is false.",
        confidence: 0.9,
        sources: [{ type: 'core_knowledge', name: 'Programming Basics' }],
        topics: ['python', 'control_flow', 'iteration']
      }
    ];

    for (const knowledge of defaultKnowledge) {
      await this.saveKnowledge(knowledge.key, knowledge);
    }
  }

  async initializeUserIdentity() {
    const defaultIdentity = {
      name: "Dawda Mbowe",
      aliases: ["Dion", "Dave", "Dion_Verse", "King"],
      location: "Tallinding, The Gambia",
      academicLevel: "Grade 12",
      school: "ABC Senior Secondary School",
      examFocus: "WASSCE 2026",
      interests: ["coding", "logic", "technology", "computers"],
      personality: {
        introversion: 0.9,
        focusPreference: "deep",
        communicationStyle: "precise",
        dislikes: ["noise", "small_talk", "distractions"]
      },
      values: ["independence", "clarity", "growth", "focus"]
    };

    await this.saveIdentity(defaultIdentity);
  }
}
