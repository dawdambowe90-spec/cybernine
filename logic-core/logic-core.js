// ==========================================
// CYBERNINE NPLA — LOGIC CORE
// ==========================================

/**
 * Main Logic Core
 * Orchestrates all NPLA components to create LLM-like behavior
 * using deterministic logic, not neural networks.
 */

import { IntentClassifier } from './intent-classifier.js';
import { ReasoningEngine } from './reasoning-engine.js';
import { ResponseGenerator } from './response-generator.js';
import { MemoryManager } from '../memory/memory-manager.js';
import { KnowledgeGraph } from '../memory/knowledge-graph.js';
import { LearningEngine } from '../memory/learning-engine.js';
import { WebRetriever } from '../web-retriever.js';
import { FactExtractor } from './fact-extractor.js';
import { KnowledgeLoader } from './knowledge-loader.js';
import { SchemaMapper } from './knowledge/schema-mapper.js';

export class LogicCore {
  constructor() {
    this.memory = new MemoryManager();
    this.intentClassifier = new IntentClassifier();
    this.reasoningEngine = null; // Initialized after memory
    this.responseGenerator = new ResponseGenerator();
    this.knowledgeGraph = null; // Initialized after memory
    this.learningEngine = null; // Initialized after memory
    this.knowledgeLoader = null; // Initialized after memory
    this.initialized = false;
    this.context = {
      currentConversationId: null,
      domain: null,
      topics: [],
      lastIntent: null
    };
  }

  /**
   * Initialize the logic core
   */
  async init() {
    console.log('[LogicCore] Initializing...');
    
    // Initialize memory
    await this.memory.init();

    // Initialize dependent components
    this.reasoningEngine = new ReasoningEngine(this.memory);
    this.knowledgeGraph = new KnowledgeGraph(this.memory);
    this.learningEngine = new LearningEngine(this.memory);
    this.knowledgeLoader = new KnowledgeLoader(this.memory);

    // Check if first run
    const identity = await this.memory.getIdentity();
    if (!identity) {
      console.log('[LogicCore] First run - initializing defaults');
      await this.memory.initializeUserIdentity();
      await this.memory.initializeDefaultKnowledge();
      
      // Load All Knowledge Domains (Recursive Phase 6)
      await this.knowledgeLoader.loadAllKnowledge();
      
      await this.knowledgeGraph.buildFromKnowledge();
    } else {
        // Force reload all knowledge on every boot (good for dev)
        await this.knowledgeLoader.loadAllKnowledge();
    }

    this.initialized = true;
    console.log('[LogicCore] Initialization complete');
  }

  /**
   * Process user message
   * Main entry point for the logic system
   */
  async processMessage(userMessage, conversationId) {
    if (!this.initialized) {
      throw new Error('LogicCore not initialized');
    }

    // Generate unique trace ID for debug correlation
    const traceId = window.CYBERNINE_DEBUG ? `trace_${crypto.randomUUID()}` : null;
    const timestamp = Date.now();

    console.log('[LogicCore] Processing:', userMessage);

    // Update context
    this.context.currentConversationId = conversationId;

    // Step 1: Classify intent
    const intents = this.intentClassifier.classify(userMessage, this.context);
    const primaryIntent = intents[0];

    console.log('[LogicCore] Intent:', primaryIntent.intent, 'Confidence:', primaryIntent.confidence);

    // Step 2: Reason about the query
    let reasoningResult;
    try {
      reasoningResult = await this.reasoningEngine.process(
        primaryIntent.intent,
        userMessage,
        this.context
      );
    } catch (err) {
      console.error('[LogicCore] ReasoningEngine crashed:', err);
      reasoningResult = { 
        response: null, 
        confidence: 0, 
        metadata: { error: err.message } 
      };
    }

    console.log('[LogicCore] Reasoning confidence:', reasoningResult.confidence);

    // =================================================================================
    // STEP 2.5: WEB ENRICHMENT (Sovereign & Logic-Driven & Learning)
    // =================================================================================
    let enrichedFacts = [];
    let webEnrichmentDebug = null;
    
    // Enrichment Criteria:
    // 1. We are online.
    // 2. Confidence is below "High" threshold (0.75).
    // 3. We are not explicitly told NOT to search.
    const isOnline = navigator.onLine;
    const needsEnrichment = isOnline && (
        reasoningResult.confidence < 0.75 || 
        primaryIntent.intent === 'web_search' ||
        userMessage.match(/^(search|find|lookup|google)/i)
    );

    if (needsEnrichment) {
      try {
        console.log('[LogicCore] Attempting Web Enrichment (Low confidence or explicit search)...');
        
        // Determine topic
        let searchTopic = userMessage
            .replace(/^(what|who|where) (is|of|are|was|does) /i, '')
            .replace(/^(search for|find|lookup|google|browse) /i, '')
            .replace(/[?]$/, '')
            .trim();
        
        if (primaryIntent.metadata && primaryIntent.metadata.entities && primaryIntent.metadata.entities.length > 0) {
          searchTopic = primaryIntent.metadata.entities[0];
        }

        if (searchTopic.length < 2) throw new Error("Search topic too short");

        // 1. Fetch
        const retrievalResult = await WebRetriever.search(searchTopic);
        
        // 2. Extract & Learn
        if (retrievalResult && retrievalResult.success) {
          const rawExtractions = FactExtractor.extract(retrievalResult);
          
          // 3. Map to Schema & Persist
          let targetDomain = 'life'; 
          const lowerTopic = searchTopic.toLowerCase();
          if (lowerTopic.match(/laptop|computer|ram|cpu|phone|tech|gaming/i)) targetDomain = 'consumer_tech';
          if (lowerTopic.match(/business|profit|market|economy/i)) targetDomain = 'business';
          if (lowerTopic.match(/science|physics|chemistry|biology/i)) targetDomain = 'science';

          const savedItems = [];
          for (const raw of rawExtractions) {
              const mapped = SchemaMapper.mapToSchema(raw, targetDomain);
              if (mapped) {
                  await this.memory.saveKnowledge(mapped.id, mapped);
                  savedItems.push(mapped);
              }
          }
          
          enrichedFacts = savedItems;
          console.log(`[LogicCore] Learned ${savedItems.length} new facts about "${searchTopic}" in domain "${targetDomain}".`);
          
          webEnrichmentDebug = {
            status: 'success',
            topic: searchTopic,
            source: retrievalResult.source,
            factsValid: savedItems.length,
            message: `Fetched "${retrievalResult.title}". Learned ${savedItems.length} new facts/rules permanently.`
          };

          if (window.CYBERNINE_DEBUG && traceId) {
               this._emitDebugUpdate(traceId, { webEnrichment: webEnrichmentDebug });
          }

        } else {
           webEnrichmentDebug = { status: 'failed', message: retrievalResult?.error || 'No results' };
           console.log('[LogicCore] Web Enrichment failed or yielded no results.');
        }
      } catch (enrichErr) {
        console.error('[LogicCore] Web Enrichment crashed:', enrichErr);
        webEnrichmentDebug = { status: 'error', message: enrichErr.message };
      }
    }

    // Step 3: Generate response
    // Pass enrichedFacts to generator
    const userContext = await this.getUserContext();
    
    let response = this.responseGenerator.generate(
      reasoningResult,
      primaryIntent.intent,
      userContext
    );

    // Enhance response with web facts
    if (enrichedFacts.length > 0) {
      // Find the best 'definition' or 'spec' to show
      const mainFact = enrichedFacts.find(f => f.type === 'definition') || enrichedFacts[0];
      
      if (mainFact) {
         const content = mainFact.content || mainFact.value;
         
         // If confidence was low, REPLACE the uncertain response with the fact.
         if (reasoningResult.confidence < 0.4) {
           response = content; 
           reasoningResult.confidence = 0.9; 
         } else {
           // Otherwise, add it as supporting context
           response += `\n\n(Context: ${content})`;
         }
      }
    }

    // Step 4: Update context
    this.context.lastIntent = primaryIntent.intent;
    if (primaryIntent.metadata.domain) {
      this.context.domain = primaryIntent.metadata.domain;
    }

    // Step 5: Save conversation turn
    await this.saveConversationTurn(conversationId, {
      user: userMessage,
      assistant: response,
      intent: primaryIntent.intent,
      confidence: reasoningResult.confidence,
      timestamp: Date.now()
    });


    // Step 6: Learn from interaction
    await this.learningEngine.analyzeConversation({
      turns: [{
        user: userMessage,
        assistant: response,
        intent: primaryIntent.intent
      }]
    });

    // Step 7: Emit debug trace (if debug mode enabled)
    if (window.CYBERNINE_DEBUG) {
      this._emitDebugTrace({
        traceId,
        timestamp,
        conversationId,
        userMessage,
        intents,
        primaryIntent,
        reasoningResult,
        response,
        userContext,
        webEnrichment: webEnrichmentDebug // Include final status
      });
    }

    return {
      response,
      confidence: reasoningResult.confidence,
      intent: primaryIntent.intent,
      needsVerification: false, // Deprecated gemini verification
      traceId 
    };
  }

  /**
   * Helper to emit updates to an existing trace
   */
  _emitDebugUpdate(traceId, updateData) {
      const event = new CustomEvent('cybernine:debug:update', {
        detail: {
          traceId,
          ...updateData
        }
      });
      window.dispatchEvent(event);
  }

  /**
   * Get user context for response generation
   */
  async getUserContext() {
    const identity = await this.memory.getIdentity();
    const preferences = this.learningEngine.getPreferences();

    return {
      userLevel: identity?.academicLevel || 'Grade 12',
      domain: this.context.domain,
      topics: this.context.topics,
      preferences,
      showThinking: preferences.wants_detail > 0.5
    };
  }

  /**
   * Save conversation turn
   */
  async saveConversationTurn(conversationId, turn) {
    let conversation = await this.memory.getConversation(conversationId);
    
    if (!conversation) {
      conversation = {
        id: conversationId,
        turns: [],
        startTime: Date.now()
      };
    }

    conversation.turns.push(turn);
    await this.memory.saveConversation(conversation);
  }

  /**
   * Record user correction
   */
  async recordCorrection(topic, userVersion, systemVersion) {
    await this.learningEngine.recordCorrection(
      topic,
      userVersion,
      systemVersion,
      0.5 // Initial confidence after correction
    );
  }

  /**
   * Get system status
   */
  async getStatus() {
    const identity = await this.memory.getIdentity();
    const insights = await this.learningEngine.getInsights();
    const recentConversations = await this.memory.getRecentConversations(5);

    return {
      initialized: this.initialized,
      user: identity?.name || 'Unknown',
      conversationCount: recentConversations.length,
      learningInsights: insights,
      context: this.context
    };
  }

  /**
   * Emit debug trace (Debug mode only)
   * Creates a comprehensive decision trace and emits it as an event
   */
  _emitDebugTrace(data) {
    const {
      traceId,
      timestamp,
      conversationId,
      userMessage,
      intents,
      primaryIntent,
      reasoningResult,
      response,
      userContext
    } = data;

    // Calculate intent margin (ambiguity indicator)
    const intentMargin = intents.length >= 2 
      ? intents[0].confidence - intents[1].confidence 
      : 1.0;

    // Determine mode and action (LOGIC-FIRST, NO GEMINI)
    const isOnline = navigator.onLine;
    const confidence = reasoningResult.confidence;
    
    // Confidence thresholds
    const HIGH_CONFIDENCE = 0.75;
    const MEDIUM_CONFIDENCE = 0.45;
    
    let mode = 'logic_only';
    let action = 'respond_direct';
    let reason = 'high_confidence';
    let needsWebEnrichment = false;

    if (!isOnline) {
      mode = 'offline';
      action = 'respond_direct';
      reason = 'offline_mode';
    } else if (confidence >= HIGH_CONFIDENCE) {
      mode = 'logic_only';
      action = 'respond_direct';
      reason = 'confidence_above_high_threshold';
    } else if (confidence >= MEDIUM_CONFIDENCE) {
      mode = 'logic_only';
      action = 'respond_with_caveat';
      reason = 'medium_confidence';
    } else {
      // Low confidence - mark for web enrichment (future)
      mode = isOnline ? 'web_enrichment_needed' : 'offline';
      action = isOnline ? 'mark_for_enrichment' : 'respond_with_uncertainty';
      reason = 'confidence_below_medium_threshold';
      needsWebEnrichment = isOnline;
    }

    // Create memory snapshot
    const memorySnapshot = {
      conversationId: this.context.currentConversationId,
      domain: this.context.domain,
      topics: [...(this.context.topics || [])],
      lastIntent: this.context.lastIntent,
      recentLearnings: [] // Could be populated from learningEngine if needed
    };

    // Freeze memory snapshot
    Object.freeze(memorySnapshot);
    Object.freeze(memorySnapshot.topics);

    // Create confidence breakdown (if available from reasoningResult)
    const confidenceBreakdown = reasoningResult.breakdown || {
      source_trust: confidence * 0.9,
      rule_strength: confidence * 1.1,
      context_match: confidence * 0.8,
      user_validation: confidence * 0.7
    };

    // Freeze confidence breakdown
    Object.freeze(confidenceBreakdown);

    // Create decision trace object
    const trace = {
      traceId,
      timestamp,
      conversationId,
      userMessage,
      
      // Intent Classification
      intents: intents.map(i => ({ ...i })),
      intentMargin,
      selectedIntent: primaryIntent.intent,
      
      // Reasoning & Confidence
      logicConfidence: confidence,
      highConfidenceThreshold: HIGH_CONFIDENCE,
      mediumConfidenceThreshold: MEDIUM_CONFIDENCE,
      confidenceBreakdown,
      
      // Decision Path
      mode,
      action,
      reason,
      needsWebEnrichment,
      fallbackReady: true,
      
      // Memory State
      memorySnapshot,
      
      // Web Enrichment (will be updated by main.js if web fetch occurs)
      webEnrichment: null,
      
      // Final Output
      response,
      responseSource: 'logic' // Will be updated if Gemini is used
    };

    // Freeze intents array and each intent object
    trace.intents.forEach(intent => Object.freeze(intent));
    Object.freeze(trace.intents);

    // Freeze the entire trace object
    Object.freeze(trace);

    // Emit debug event
    window.dispatchEvent(new CustomEvent('cybernine:debug', {
      detail: trace
    }));

    console.log('[LogicCore] Debug trace emitted:', traceId);
  }
}
