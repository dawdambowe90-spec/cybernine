// ==========================================
// CYBERNINE NPLA — DEBUG CONSOLE
// ==========================================

/**
 * Debug Console for CyberNine NPLA
 * Provides visibility into hybrid AI decision-making process
 * Zero impact on production logic - only active when DEBUG mode enabled
 */

export class DebugConsole {
  constructor() {
    this.traces = [];
    this.maxTraces = 50; // Keep last 50 traces
    this.container = null;
    this.activeTab = 'trace';
    this.expandedTraces = new Set();
  }

  /**
   * Initialize debug console
   */
  init() {
    console.log('[DebugConsole] Initializing...');
    
    // Create UI
    this.createUI();
    
    // Attach event listeners
    this.attachEventListeners();
    
    // Listen for debug events
    this.listenForDebugEvents();
    
    console.log('[DebugConsole] Ready');
  }

  /**
   * Create debug console UI
   */
  createUI() {
    this.container = document.getElementById('debugConsole');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'debugConsole';
      this.container.className = 'debug-console';
      document.body.appendChild(this.container);
    }

    this.render();
  }

  /**
   * Render debug console
   */
  render() {
    this.container.innerHTML = `
      <div class="debug-header">
        <div class="debug-title">
          <span class="debug-icon">🔍</span>
          <span>CyberNine Debug Console</span>
          <span class="debug-badge">${this.traces.length}</span>
        </div>
        <div class="debug-controls">
          <button class="debug-btn" id="debugMinimize" title="Minimize">─</button>
          <button class="debug-btn" id="debugClose" title="Close">×</button>
        </div>
      </div>

      <div class="debug-tabs">
        <button class="debug-tab ${this.activeTab === 'trace' ? 'active' : ''}" data-tab="trace">
          Decision Trace
        </button>
        <button class="debug-tab ${this.activeTab === 'memory' ? 'active' : ''}" data-tab="memory">
          Memory
        </button>
        <button class="debug-tab ${this.activeTab === 'export' ? 'active' : ''}" data-tab="export">
          Export
        </button>
      </div>

      <div class="debug-content">
        ${this.renderTabContent()}
      </div>
    `;

    // Reattach event listeners after render
    this.attachTabListeners();
  }

  /**
   * Render active tab content
   */
  renderTabContent() {
    switch (this.activeTab) {
      case 'trace':
        return this.renderTraceTab();
      case 'memory':
        return this.renderMemoryTab();
      case 'export':
        return this.renderExportTab();
      default:
        return '<div class="debug-empty">Unknown tab</div>';
    }
  }

  /**
   * Render Decision Trace tab
   */
  renderTraceTab() {
    if (this.traces.length === 0) {
      return `
        <div class="debug-empty">
          <p>No traces yet. Send a message to see decision traces.</p>
        </div>
      `;
    }

    const tracesHTML = this.traces
      .slice()
      .reverse()
      .map((trace, index) => this.renderTrace(trace, this.traces.length - 1 - index))
      .join('');

    return `<div class="debug-traces">${tracesHTML}</div>`;
  }

  /**
   * Render single trace
   */
  renderTrace(trace, index) {
    const isExpanded = this.expandedTraces.has(index);
    const timeAgo = this.getTimeAgo(trace.timestamp);
    const modeColor = this.getModeColor(trace.mode);
    const modeIcon = this.getModeIcon(trace.mode);

    return `
      <div class="debug-trace ${isExpanded ? 'expanded' : ''}" data-index="${index}">
        <div class="debug-trace-header" data-index="${index}">
          <div class="debug-trace-title">
            <span class="debug-trace-icon" style="color: ${modeColor}">${modeIcon}</span>
            <span class="debug-trace-number">#${index + 1}</span>
            <span class="debug-trace-time">${timeAgo}</span>
            <span class="debug-trace-mode" style="background: ${modeColor}20; color: ${modeColor}">
              ${trace.mode}
            </span>
          </div>
          <span class="debug-trace-toggle">${isExpanded ? '▼' : '▶'}</span>
        </div>

        ${isExpanded ? `
          <div class="debug-trace-body">
            <!-- User Message -->
            <div class="debug-section">
              <div class="debug-section-title">User Message</div>
              <div class="debug-message">${this.escapeHtml(trace.userMessage)}</div>
            </div>

            <!-- Intent Classification -->
            <div class="debug-section">
              <div class="debug-section-title">Intent Classification</div>
              ${this.renderIntents(trace.intents, trace.intentMargin)}
            </div>

            <!-- Confidence -->
            <div class="debug-section">
              <div class="debug-section-title">Confidence Analysis</div>
              ${this.renderConfidence(trace.logicConfidence, trace.highConfidenceThreshold || 0.8, trace.confidenceBreakdown)}
            </div>

            <!-- Decision Path -->
            <div class="debug-section">
              <div class="debug-section-title">Decision Path</div>
              ${this.renderDecisionPath(trace)}
            </div>

            <!-- Web Enrichment (Placeholder/Future) -->
            ${trace.webEnrichment ? `
              <div class="debug-section">
                <div class="debug-section-title">Web Enrichment</div>
                <div class="debug-message">
                  <div>Status: ${trace.webEnrichment.status}</div>
                  <div class="debug-code">${trace.webEnrichment.message}</div>
                </div>
              </div>
            ` : ''}

            <!-- Final Response -->
            <div class="debug-section">
              <div class="debug-section-title">Final Response</div>
              <div class="debug-response-source">Source: ${trace.responseSource || 'logic'}</div>
              <div class="debug-message">${this.escapeHtml(trace.response?.substring(0, 200) || 'N/A')}${trace.response?.length > 200 ? '...' : ''}</div>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  /**
   * Render intents
   */
  renderIntents(intents, margin) {
    if (!intents || intents.length === 0) {
      return '<div class="debug-empty-small">No intents detected</div>';
    }

    const intentsHTML = intents
      .map((intent, index) => `
        <div class="debug-intent ${index === 0 ? 'primary' : ''}">
          <div class="debug-intent-name">${intent.intent}</div>
          <div class="debug-intent-bar">
            <div class="debug-intent-fill" style="width: ${intent.confidence * 100}%"></div>
          </div>
          <div class="debug-intent-score">${(intent.confidence * 100).toFixed(0)}%</div>
        </div>
      `)
      .join('');

    const marginWarning = margin !== undefined && margin < 0.2 
      ? `<div class="debug-warning">⚠️ Low margin (${(margin * 100).toFixed(0)}%) - ambiguous intent</div>` 
      : '';

    return intentsHTML + marginWarning;
  }

  /**
   * Render confidence
   */
  renderConfidence(confidence, threshold, breakdown) {
    const passed = confidence >= threshold;
    const percentage = (confidence * 100).toFixed(0);
    const thresholdPercentage = (threshold * 100).toFixed(0);

    return `
      <div class="debug-confidence">
        <div class="debug-confidence-main">
          <div class="debug-confidence-label">
            Logic Confidence: <strong>${percentage}%</strong> / ${thresholdPercentage}%
          </div>
          <div class="debug-confidence-bar">
            <div class="debug-confidence-fill ${passed ? 'pass' : 'fail'}" 
                 style="width: ${percentage}%"></div>
            <div class="debug-confidence-threshold" 
                 style="left: ${thresholdPercentage}%"></div>
          </div>
        </div>
        ${breakdown ? `
          <details class="debug-breakdown">
            <summary>Show Breakdown</summary>
            <div class="debug-breakdown-items">
              ${Object.entries(breakdown).map(([key, value]) => `
                <div class="debug-breakdown-item">
                  <span>${key.replace(/_/g, ' ')}</span>
                  <span>${(value * 100).toFixed(0)}%</span>
                </div>
              `).join('')}
            </div>
          </details>
        ` : ''}
      </div>
    `;
  }

  /**
   * Render decision path
   */
  renderDecisionPath(trace) {
    return `
      <div class="debug-decision">
        <div class="debug-decision-item">
          <span class="debug-decision-label">Action:</span>
          <span class="debug-decision-value">${trace.action}</span>
        </div>
        <div class="debug-decision-item">
          <span class="debug-decision-label">Reason:</span>
          <span class="debug-decision-value">${trace.reason}</span>
        </div>
        <div class="debug-decision-item">
          <span class="debug-decision-label">Fallback Ready:</span>
          <span class="debug-decision-value">${trace.fallbackReady ? '✓ Yes' : '✗ No'}</span>
        </div>
      </div>
    `;
  }

  /**
   * Render Memory tab
   */
  renderMemoryTab() {
    const latestTrace = this.traces[this.traces.length - 1];
    if (!latestTrace || !latestTrace.memorySnapshot) {
      return `
        <div class="debug-empty">
          <p>No memory snapshot available yet.</p>
        </div>
      `;
    }

    const memory = latestTrace.memorySnapshot;

    return `
      <div class="debug-memory">
        <div class="debug-section">
          <div class="debug-section-title">Current Context</div>
          <div class="debug-memory-item">
            <span>Conversation ID:</span>
            <span class="debug-code">${memory.conversationId || 'N/A'}</span>
          </div>
          <div class="debug-memory-item">
            <span>Domain:</span>
            <span>${memory.domain || 'None'}</span>
          </div>
          <div class="debug-memory-item">
            <span>Topics:</span>
            <span>${memory.topics?.join(', ') || 'None'}</span>
          </div>
          <div class="debug-memory-item">
            <span>Last Intent:</span>
            <span>${memory.lastIntent || 'None'}</span>
          </div>
        </div>

        ${memory.recentLearnings && memory.recentLearnings.length > 0 ? `
          <div class="debug-section">
            <div class="debug-section-title">Recent Learnings</div>
            ${memory.recentLearnings.map(learning => `
              <div class="debug-learning">${this.escapeHtml(JSON.stringify(learning, null, 2))}</div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  /**
   * Render Export tab
   */
  renderExportTab() {
    return `
      <div class="debug-export">
        <div class="debug-section">
          <div class="debug-section-title">Export Debug Data</div>
          <p>Download all debug traces as JSON for analysis.</p>
          <button class="debug-export-btn" id="debugExportBtn">
            📥 Download JSON (${this.traces.length} traces)
          </button>
        </div>

        <div class="debug-section">
          <div class="debug-section-title">Clear Data</div>
          <p>Remove all debug traces from memory.</p>
          <button class="debug-clear-btn" id="debugClearBtn">
            🗑️ Clear All Traces
          </button>
        </div>
      </div>
    `;
  }

  /**
   * Attach event listeners
   */
  attachEventListeners() {
    // Close button
    document.addEventListener('click', (e) => {
      if (e.target.id === 'debugClose') {
        this.close();
      }
      if (e.target.id === 'debugMinimize') {
        this.minimize();
      }
      if (e.target.id === 'debugExportBtn') {
        this.exportData();
      }
      if (e.target.id === 'debugClearBtn') {
        this.clearData();
      }
    });

    // Trace toggle
    document.addEventListener('click', (e) => {
      const header = e.target.closest('.debug-trace-header');
      if (header) {
        const index = parseInt(header.dataset.index);
        this.toggleTrace(index);
      }
    });

    // Keyboard shortcut (Ctrl+Shift+D)
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        this.toggle();
      }
    });
  }

  /**
   * Attach tab listeners
   */
  attachTabListeners() {
    document.querySelectorAll('.debug-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        this.activeTab = e.target.dataset.tab;
        this.render();
      });
    });
  }

  /**
   * Listen for debug events
   */
  listenForDebugEvents() {
    window.addEventListener('cybernine:debug', (e) => {
      this.addTrace(e.detail);
    });

    // Listen for trace updates (e.g., when web enrichment completes)
    window.addEventListener('cybernine:debug:update', (e) => {
      this.updateTrace(e.detail);
    });
  }

  /**
   * Add trace
   */
  addTrace(trace) {
    this.traces.push(trace);
    
    // Keep only last N traces
    if (this.traces.length > this.maxTraces) {
      this.traces.shift();
    }

    // Re-render if on trace tab
    if (this.activeTab === 'trace') {
      this.render();
    }
  }

  /**
   * Update existing trace
   */
  updateTrace(updateData) {
    const { traceId, webEnrichment, responseSource } = updateData;
    
    // Find the trace by traceId
    const trace = this.traces.find(t => t.traceId === traceId);
    if (!trace) {
      console.warn('[DebugConsole] Trace not found for update:', traceId);
      return;
    }

    // Update the trace (we need to unfreeze it first by creating a new object)
    const index = this.traces.indexOf(trace);
    const updatedTrace = {
      ...trace,
      webEnrichment,
      responseSource
    };

    // Freeze the updated trace
    if (webEnrichment) {
      Object.freeze(webEnrichment);
    }
    Object.freeze(updatedTrace);

    // Replace the trace
    this.traces[index] = updatedTrace;

    // Re-render if on trace tab
    if (this.activeTab === 'trace') {
      this.render();
    }
  }

  /**
   * Toggle trace expansion
   */
  toggleTrace(index) {
    if (this.expandedTraces.has(index)) {
      this.expandedTraces.delete(index);
    } else {
      this.expandedTraces.add(index);
    }
    this.render();
  }

  /**
   * Toggle console visibility
   */
  toggle() {
    this.container.classList.toggle('hidden');
    localStorage.setItem('cybernine_debug_visible', !this.container.classList.contains('hidden'));
  }

  /**
   * Close console
   */
  close() {
    this.container.classList.add('hidden');
    localStorage.setItem('cybernine_debug_visible', 'false');
  }

  /**
   * Minimize console
   */
  minimize() {
    this.container.classList.toggle('minimized');
  }

  /**
   * Export data
   */
  exportData() {
    const data = {
      exportTime: new Date().toISOString(),
      traceCount: this.traces.length,
      traces: this.traces
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cybernine-debug-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Clear data
   */
  clearData() {
    if (confirm('Clear all debug traces?')) {
      this.traces = [];
      this.expandedTraces.clear();
      this.render();
    }
  }

  /**
   * Utility: Get time ago
   */
  getTimeAgo(timestamp) {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  }

  /**
   * Utility: Get mode color
   */
  getModeColor(mode) {
    const colors = {
      'offline': '#6b7280',
      'logic_only': '#10b981',
      'web_enrichment_needed': '#f59e0b',
      'hybrid': '#3b82f6'
    };
    return colors[mode] || '#6b7280';
  }

  /**
   * Utility: Get mode icon
   */
  getModeIcon(mode) {
    const icons = {
      'offline': '🔌',
      'logic_only': '🧠',
      'web_enrichment_needed': '🌐',
      'hybrid': '⚡'
    };
    return icons[mode] || '❓';
  }

  /**
   * Utility: Escape HTML
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}
