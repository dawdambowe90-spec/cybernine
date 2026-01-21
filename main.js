// ==========================================
// CYBERNINE — MAIN APPLICATION
// ==========================================

import { StorageService } from './storage.js';
import { SettingsManager } from './config.js';
import { SettingsUI } from './settings-ui.js';
import { VoiceInputService } from './voice.js';
import { TTSService } from './tts.js';
import { LogicCore } from './logic-core/logic-core.js';

// Initialize services
const storage = new StorageService();
const settings = new SettingsManager();
const settingsUI = new SettingsUI();
const voiceService = new VoiceInputService();
const ttsService = new TTSService();
const logicCore = new LogicCore();

// Expose storage for settings UI
window.cybernineStorage = storage;

// State Management
const state = {
  currentConversationId: null,
  conversations: [],
  messages: {},
  sidebarCollapsed: false,
  isTyping: false,
  autoScroll: true,
  initialized: false
};


// DOM Elements
const elements = {
  sidebar: document.getElementById('sidebar'),
  sidebarToggle: document.getElementById('sidebarToggle'),
  sidebarOverlay: document.getElementById('sidebarOverlay'),
  newChatBtn: document.getElementById('newChatBtn'),
  conversationsList: document.getElementById('conversationsList'),
  chatMessages: document.getElementById('chatMessages'),
  chatContainer: document.getElementById('chatContainer'),
  messageInput: document.getElementById('messageInput'),
  sendBtn: document.getElementById('sendBtn'),
  micBtn: document.getElementById('micBtn'),
  inputWrapper: document.getElementById('inputWrapper'),
  settingsBtn: document.getElementById('settingsBtn'),
  modelSelect: document.getElementById('modelSelect'),
};

// ==========================================
// INITIALIZATION
// ==========================================

// Make TTS available globally for the onclick handler
window.speakText = (btn) => {
  const textDiv = btn.nextElementSibling;
  const text = textDiv.textContent;
  ttsService.toggle(text);
  
  // Visual feedback
  btn.classList.toggle('speaking');
};


async function init() {
  // Safe library check
  if (typeof marked === 'undefined') {
    console.warn('⚠️ Marked.js not loaded yet, retrying in 100ms...');
    setTimeout(init, 100);
    return;
  }

  // Initialize storage
  await storage.init();
  
  // Load saved conversations
  const savedConversations = await storage.getConversations();
  
  if (savedConversations && savedConversations.length > 0) {
    state.conversations = savedConversations;
    
    // Set first conversation as active
    state.currentConversationId = savedConversations[0].id;
    state.conversations[0].active = true;
    
    // Load messages for active conversation
    const messages = await storage.getMessages(state.currentConversationId);
    if (messages) {
      state.messages[state.currentConversationId] = messages;
    }
  } else {
    // Create initial conversation
    createNewChat();
  }
  
  // Render UI
  renderConversations();
  renderMessages();
  attachEventListeners();
  
  // Initialize Model Selector state
  const currentProvider = settings.getCurrentProvider();
  if (elements.modelSelect) {
    elements.modelSelect.value = currentProvider;
    
    elements.modelSelect.addEventListener('change', (e) => {
      const newProvider = e.target.value;
      aiService.setProvider(newProvider);
      console.log(`Provider switched to: ${newProvider}`);
    });
  }
  
  // Initialize Logic Core
  try {
    await logicCore.init();
    console.log('✅ Logic Core initialized');
  } catch (error) {
    console.error('❌ Logic Core initialization failed:', error);
  }

  // Initialize Debug Console (if debug mode enabled)
  const urlParams = new URLSearchParams(window.location.search);
  const debugParam = urlParams.get('debug');
  // Enable debug mode if URL flag is present, local storage is set, OR we are in dev environment
  const debugMode = debugParam === 'true' || debugParam === '1' || 
                    localStorage.getItem('cybernine_debug_mode') === 'true' ||
                    import.meta.env.DEV;

  if (debugMode) {
    window.CYBERNINE_DEBUG = true;
    localStorage.setItem('cybernine_debug_mode', 'true');
    
    // Dynamically import debug console
    const { DebugConsole } = await import('./debug-console.js');
    const debugConsole = new DebugConsole();
    debugConsole.init();
    
    console.log('🔍 Debug Console enabled');

    // Load and expose Verification Suite
    try {
        const { runCyberNineTests } = await import('./tests/cybernine-v2.test.js');
        // Expose classes for manual scripting
        const { MemoryManager } = await import('./memory/memory-manager.js');
        const { ReasoningEngine } = await import('./logic-core/reasoning-engine.js');
        
        window.runCyberNineTests = runCyberNineTests;
        window.MemoryManager = MemoryManager;
        window.ReasoningEngine = ReasoningEngine;

        console.log('🧪 CyberNine v2 Test Suite loaded. Run "runCyberNineTests()" to verify.');
    } catch (e) {
        console.warn('Could not load test suite:', e);
    }
  } else {
    window.CYBERNINE_DEBUG = false;
  }

  console.log('✅ CyberNine initialized');
}



// ==========================================
// SIDEBAR MANAGEMENT
// ==========================================

function renderConversations() {
  elements.conversationsList.innerHTML = state.conversations
    .map(conv => `
      <button 
        class="conversation-item ${conv.active ? 'active' : ''}" 
        data-id="${conv.id}"
      >
        ${conv.title}
      </button>
    `)
    .join('');
  
  // Attach click handlers
  document.querySelectorAll('.conversation-item').forEach(item => {
    item.addEventListener('click', () => switchConversation(item.dataset.id));
  });
}

function switchConversation(id) {
  state.conversations.forEach(conv => {
    conv.active = conv.id === id;
  });
  state.currentConversationId = id;
  renderConversations();
  renderMessages();
}

function toggleSidebar() {
  state.sidebarCollapsed = !state.sidebarCollapsed;
  elements.sidebar.classList.toggle('collapsed', state.sidebarCollapsed);
  
  // PWA/Mobile Focus: Toggle "open" class for mobile drawer
  if (window.innerWidth <= 768) {
    const isOpen = elements.sidebar.classList.toggle('open');
    if (elements.sidebarOverlay) {
      elements.sidebarOverlay.classList.toggle('active', isOpen);
    }
  }
}

function attachOverlayListener() {
  if (elements.sidebarOverlay) {
    elements.sidebarOverlay.addEventListener('click', () => {
      if (!state.sidebarCollapsed) toggleSidebar();
    });
  }
}

function createNewChat() {
  // Clear current conversation messages
  const currentMessages = state.messages[state.currentConversationId];
  if (currentMessages && currentMessages.length === 0) {
    // Already in empty state
    return;
  }
  
  // Create new conversation
  const newId = `chat-${Date.now()}`;
  state.conversations.forEach(conv => conv.active = false);
  
  const newConv = {
    id: newId,
    title: 'New conversation',
    active: true,
    timestamp: Date.now()
  };
  
  state.conversations.unshift(newConv);
  state.messages[newId] = [];
  state.currentConversationId = newId;
  
  // Save to storage
  storage.saveConversation(newConv);
  
  renderConversations();
  renderMessages();
  elements.messageInput.focus();
}

// ==========================================
// CHAT MANAGEMENT
// ==========================================

function renderMessages() {
  const messages = state.messages[state.currentConversationId] || [];
  
  console.log('Rendering messages:', messages.length, messages);
  
  if (messages.length === 0) {
    elements.chatMessages.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-logo">
          <!-- Simple Geometric Logo Placeholder -->
          <svg viewBox="0 0 24 24" fill="none" class="w-full h-full">
            <circle cx="12" cy="12" r="10" stroke="url(#logoGradient)" stroke-width="1.5"/>
            <path d="M12 7v5l3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            <defs>
              <linearGradient id="logoGradient" x1="0" y1="0" x2="24" y2="24">
                <stop offset="0%" stop-color="#8b5cf6"/>
                <stop offset="100%" stop-color="#3b82f6"/>
              </linearGradient>
            </defs>
          </svg>
        </div>
        <p>Your personal AI workspace. Start by typing a question or command.</p>
      </div>
    `;
    return;
  }
  
  const messagesHTML = messages
    .map((msg, index) => createMessageHTML(msg, index))
    .join('');
  
  console.log('Messages HTML length:', messagesHTML.length);
  
  elements.chatMessages.innerHTML = messagesHTML;
  
  // Always scroll to bottom after rendering
  setTimeout(() => {
    scrollToBottom();
  }, 10);
}

function createMessageHTML(message, index) {
  
  // Parse markdown content
  const contentHtml = marked.parse(message.content);
  
  return `
    <div class="message ${message.role}" style="animation-delay: ${index * 50}ms">
      <div class="message-content">
        <div class="content">${contentHtml}${message.role === 'assistant' ? '<span class="typing-cursor persistent"></span>' : ''}</div>
        
        ${message.role === 'assistant' ? `
          <button class="tts-btn" aria-label="Read aloud" onclick="window.speakText(this)">
            🔊
          </button>
          <div class="message-text-hidden" style="display:none">${escapeHtml(message.content)}</div>
          
          <div class="message-actions">
            <button class="message-action-btn share-btn" title="Share">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M8.59 13.51l6.83 3.98m-.01-10.98l-6.82 3.98M21 17a3 3 0 11-6 0 3 3 0 016 0zM7 12a3 3 0 11-6 0 3 3 0 016 0zm14-5a3 3 0 11-6 0 3 3 0 016 0z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <button class="message-action-btn copy-btn" data-content="${escapeHtml(message.content)}" title="Copy">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M5 5V3a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2M3 7h6a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <button class="message-action-btn regenerate-btn" title="Regenerate">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M14 8a6 6 0 1 1-1.76-4.24M14 2v4.5h-4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML.replace(/"/g, '&quot;');
}



// Main Chat Functions
async function sendMessage(content) {
  if (!content.trim()) return;

  const userMessage = {
    role: 'user',
    content: content,
    timestamp: new Date().toISOString()
  };

  // Add message to state
  state.messages[state.currentConversationId].push(userMessage);
  
  // Clear input
  elements.messageInput.value = '';
  
  renderMessages();

  // Save to storage
  const conv = state.conversations.find(c => c.id === state.currentConversationId);
  if (conv) {
    if (state.messages[state.currentConversationId].length === 1) {
      conv.title = content.substring(0, 30) + '...';
      renderConversations();
    }
    await storage.saveConversation(conv);
    await storage.saveMessages(state.currentConversationId, state.messages[state.currentConversationId]);
  }

  // Small delay to ensure render completes
  await sleep(50);
  
  // Process the request
  await processAIRequest();
}

async function processAIRequest() {
  console.log('[DEBUG] processAIRequest started');
  state.isTyping = true;
  
  // Show generating animation in send button
  elements.sendBtn.classList.add('generating');
  elements.sendBtn.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" class="stop-icon">
      <rect x="7" y="7" width="10" height="10" rx="1.5" />
    </svg>
  `;
  
  const messages = state.messages[state.currentConversationId];
  const lastUserMessage = messages[messages.length - 1].content;
  console.log('[DEBUG] Last user message:', lastUserMessage);
  
  // Show thinking state
  const thinkingMessage = {
    role: 'assistant',
    content: '<div class="thinking-indicator"><span class="thinking-dot"></span><span class="thinking-dot"></span><span class="thinking-dot"></span></div>'
  };
  messages.push(thinkingMessage);
  renderMessages();
  
  // Wait for thinking duration
  await sleep(800);
  
  // Remove thinking message
  messages.pop();
  
  // Add message placeholder
  const aiMessage = {
    role: 'assistant',
    content: ''
  };
  messages.push(aiMessage);
  renderMessages();
  
  try {
    const isOnline = navigator.onLine;
    
    // HYBRID MODE: Try Logic Core first (always available)
    console.log('[HYBRID] Attempting Logic Core...');
    const logicResult = await logicCore.processMessage(
      lastUserMessage,
      state.currentConversationId
    );

    const traceId = logicResult.traceId;

    // Use logic result by default
    aiMessage.content = logicResult.response;

    // Check if web enrichment is needed (Future Implementation)
    if (isOnline && logicResult.needsVerification) {
      console.log('[HYBRID] Logic Core suggests web enrichment (Placeholder)');
      
      // TODO: Implement Web Retriever here (Option A)
      // For now, we stick with the logic result (caveated)
      
      // Update debug trace to show enrichment need (if debug mode enabled)
      if (window.CYBERNINE_DEBUG && traceId) {
        window.dispatchEvent(new CustomEvent('cybernine:debug:update', {
          detail: {
            traceId,
            webEnrichment: {
              invoked: false,
              status: 'placeholder',
              message: 'Web enrichment needed but not yet implemented'
            },
            responseSource: 'logic_with_caveat'
          }
        }));
      }
    } else {
      console.log('[HYBRID] Using direct Logic Core response');
    }

    renderMessages();
    await storage.saveMessages(state.currentConversationId, messages);
    
  } catch (error) {
    console.error('[HYBRID] Complete failure:', error);
    
    // Final fallback
    aiMessage.content = "I encountered an issue processing your request. Please try rephrasing your question.";
    
    renderMessages();
    await storage.saveMessages(state.currentConversationId, messages);
  } finally {
    restoreSendButton();
    state.isTyping = false;
  }
}

function restoreSendButton() {
  elements.sendBtn.classList.remove('generating');
  elements.sendBtn.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M18 2L9 11M18 2l-6 16-3-7-7-3 16-6z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function scrollToBottom() {
  elements.chatContainer.scrollTop = elements.chatContainer.scrollHeight;
}

// ==========================================
// EVENT LISTENERS
// ==========================================

function attachEventListeners() {
  // Sidebar toggler
  if (elements.sidebarToggle) {
    elements.sidebarToggle.addEventListener('click', toggleSidebar);
  }
  
  // New chat button
  if (elements.newChatBtn) {
    elements.newChatBtn.addEventListener('click', createNewChat);
  }

  attachOverlayListener();
  
  // Settings button
  if (elements.settingsBtn) {
    elements.settingsBtn.addEventListener('click', () => {
      settingsUI.open();
    });
  }

  // Model Selector
  if (elements.modelSelect) {
    elements.modelSelect.addEventListener('change', (e) => {
      const newProvider = e.target.value;
      aiService.setProvider(newProvider);
      console.log(`Provider switched to: ${newProvider}`);
    });
  }

  // Textarea auto-resize
  if (elements.messageInput) {
    elements.messageInput.addEventListener('input', function() {
      this.style.height = 'auto';
      this.style.height = (this.scrollHeight) + 'px';
      if (this.value === '') this.style.height = 'auto';
    });

    // Enter key to send
    elements.messageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const content = elements.messageInput.value;
        sendMessage(content);
      }
    });
  }

  // Send button
  if (elements.sendBtn) {
    elements.sendBtn.addEventListener('click', () => {
      const content = elements.messageInput ? elements.messageInput.value : '';
      sendMessage(content);
    });
  }

  // Mic button
  if (elements.micBtn) {
    elements.micBtn.addEventListener('click', () => {
      if (voiceService.isListening) {
        voiceService.stop();
        elements.micBtn.classList.remove('listening');
      } else {
        voiceService.start((text, isFinal) => {
          if (elements.messageInput) {
            elements.messageInput.value = text;
            elements.messageInput.style.height = 'auto';
            elements.messageInput.style.height = (elements.messageInput.scrollHeight) + 'px';
          }
        }, (error) => {
          console.error('Voice error:', error);
          elements.micBtn.classList.remove('listening');
        });
        elements.micBtn.classList.add('listening');
      }
    });
  }
  
  // Message actions (delegated)
  if (elements.chatMessages) {
    elements.chatMessages.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('.copy-btn');
      const regenerateBtn = e.target.closest('.regenerate-btn');
      
      if (copyBtn) {
        const content = copyBtn.dataset.content;
        navigator.clipboard.writeText(content);
        
        // visual feedback
        const originalIcon = copyBtn.innerHTML;
        copyBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" class="check-icon"><path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        setTimeout(() => {
          copyBtn.innerHTML = originalIcon;
        }, 2000);
      }
      
      const shareBtn = e.target.closest('.share-btn');
      
      if (shareBtn) {
        const messageEl = shareBtn.closest('.message');
        const content = messageEl.querySelector('.content').textContent;
        
        if (navigator.share) {
          navigator.share({
            title: 'CyberNine Conversation',
            text: content,
            url: window.location.href
          }).catch(err => console.error('Share failed:', err));
        } else {
          navigator.clipboard.writeText(content);
          // Subtle feedback instead of alert if possible, but alert is safe for mobile browsers
          alert('Message copied to clipboard (Sharing not supported)');
        }
      }

      if (regenerateBtn) {
        // Simple regenerate logic: resend last user message
        const messages = state.messages[state.currentConversationId];
        const lastUserMsgIndex = messages.findLastIndex(m => m.role === 'user');
        if (lastUserMsgIndex !== -1) {
          const lastUserMsg = messages[lastUserMsgIndex];
          // Remove messages after this point
          state.messages[state.currentConversationId] = messages.slice(0, lastUserMsgIndex + 1);
          renderMessages();
          sendMessage(lastUserMsg.content); // Use actual sendMessage logic
        }
      }
    });
  }


  // Mobile Focus: Auto-close sidebar on mobile after selecting chat
  if (elements.conversationsList) {
    elements.conversationsList.addEventListener('click', (e) => {
      if (window.innerWidth <= 768 && e.target.classList.contains('conversation-item')) {
        if (!state.sidebarCollapsed) toggleSidebar();
      }
    });
  }


}

// ==========================================
// START APPLICATION
// ==========================================

init();
console.log('✅ CyberNine Main Module Loaded');
