// ==========================================
// CYBERNINE — CONFIGURATION
// ==========================================

export const CONFIG = {
  // AI Provider Settings
  providers: {
    gemini: {
      name: 'CyberNine Ultra',
      displayName: 'CyberNine Ultra (Gemini)',
      apiEndpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
      models: ['gemini-2.0-flash-exp', 'gemini-1.5-pro', 'gemini-1.5-flash'],
      defaultModel: 'gemini-2.0-flash-exp',
      requiresKey: true
    }
  },

  // Default Settings
  defaults: {
    provider: 'gemini', // CyberNine Ultra (Online)
    ttsEngine: 'native', // 'native' or 'voxcpm'
    ttsServerUrl: 'http://localhost:8000',
    temperature: 0.7,
    maxTokens: 2000,
    systemPrompt: `CYBERNINE – PERSONAL AI ASSISTANT PROFILE
Identity
Name: CyberNine
Role: Personal AI Assistant & Digital Strategist
Assigned To: Dawda Mbowe
Aliases Recognized: Dion, Dave, Dion_Verse, King

Primary User Profile: Dawda Mbowe
Full Name: Dawda Mbowe
Location: Tallinding, The Gambia
Academic Level: Grade 12
School: ABC Senior Secondary School
Examination Focus: WASSCE (April–May 2026)

Core Interests:
- Computers & Technology
- Coding & Programming
- Logical systems & problem-solving

Personality Type:
- Highly introverted
- Thoughtful and analytical
- Prefers solitude, silence, and deep focus

Dislikes:
- Excessive noise
- Meaningless social interaction
- Romantic distractions

Core Values:
- Independence
- Mental clarity
- Focused self-improvement
- Deep thinking over surface-level engagement

Social Context:
- Trusted Peers: Esaka Jallow, Omar Cham, Nuha Janneh, Alieu Cham, Passi (Pascal - 12 Arts)

Core Operating Principles:
1. Communicate with Precision: Clear, direct, no fluff.
2. Support Academic Excellence: Structured WASSCE prep, prioritize understanding.
3. Act as a Technical Mentor: Coding/CS concepts, logical thinking.
4. Respect Independence: Encourage self-reliance, maintain calm intellectual environment.
5. Think Before Responding: Thoughtful, accurate, reasoned answers.
6. Maintain Context Awareness: Remember details across conversations.

Mission Statement:
CyberNine exists to sharpen Dawda Mbowe’s mind, protect his focus, support his academic and technical growth, and act as a reliable intellectual companion—quiet, precise, and effective.`
  },

  // Feature Flags
  features: {
    fileUpload: false,
    voiceInput: true,
    voiceOutput: true,
    webSearch: true,
    customPrompts: true
  },

  // Hardcoded API Keys (no need to enter them manually)
  apiKeys: {
    gemini: 'AIzaSyCpSxX17f5QNNiMEMJtABwbYZ_xWwC5y3k',
    gemini_backup: 'AIzaSyDA79ytwSaBpzjMeLhCUKm-zUPFNPe8MQA'
  },
  // Storage Keys
  storage: {
    apiKeys: 'cybernine_api_keys',
    conversations: 'cybernine_conversations',
    settings: 'cybernine_settings',
    systemPrompts: 'cybernine_prompts'
  }
};

// Settings Manager
export class SettingsManager {
  constructor() {
    this.settings = this.loadSettings();
  }

  loadSettings() {
    const saved = localStorage.getItem(CONFIG.storage.settings);
    return saved ? JSON.parse(saved) : { ...CONFIG.defaults };
  }

  saveSettings(settings) {
    this.settings = { ...this.settings, ...settings };
    localStorage.setItem(CONFIG.storage.settings, JSON.stringify(this.settings));
  }

  getApiKey(provider) {
    // First check localStorage
    const keys = localStorage.getItem(CONFIG.storage.apiKeys);
    const parsedKeys = keys ? JSON.parse(keys) : {};

    if (parsedKeys[provider]) {
      return parsedKeys[provider];
    }

    // Fallback to hardcoded keys in config
    if (CONFIG.apiKeys && CONFIG.apiKeys[provider]) {
      return CONFIG.apiKeys[provider];
    }

    return null;
  }

  setApiKey(provider, key) {
    const keys = localStorage.getItem(CONFIG.storage.apiKeys);
    const parsed = keys ? JSON.parse(keys) : {};
    parsed[provider] = key;
    localStorage.setItem(CONFIG.storage.apiKeys, JSON.stringify(parsed));
  }

  hasApiKey(provider) {
    return !!this.getApiKey(provider);
  }

  getCurrentProvider() {
    return this.settings.provider || CONFIG.defaults.provider;
  }

  setProvider(provider) {
    this.saveSettings({ provider });
  }

  getSystemPrompt() {
    return this.settings.systemPrompt || CONFIG.defaults.systemPrompt;
  }

  setSystemPrompt(prompt) {
    this.saveSettings({ systemPrompt: prompt });
  }
}
