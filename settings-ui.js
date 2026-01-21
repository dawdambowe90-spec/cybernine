// ==========================================
// CYBERNINE — SETTINGS UI
// ==========================================

import { CONFIG, SettingsManager } from './config.js';

const settings = new SettingsManager();

export class SettingsUI {
  constructor() {
    this.isOpen = false;
    this.modal = null;
  }

  open() {
    if (this.isOpen) return;
    
    this.createModal();
    this.isOpen = true;
  }

  close() {
    if (this.modal) {
      this.modal.remove();
      this.modal = null;
    }
    this.isOpen = false;
  }

  createModal() {
    const modal = document.createElement('div');
    modal.className = 'settings-modal';
    modal.innerHTML = `
      <div class="settings-overlay" id="settingsOverlay"></div>
      <div class="settings-panel">
        <div class="settings-header">
          <h2>⚙️ Settings</h2>
          <button class="close-btn" id="closeSettings" aria-label="Close settings">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </button>
        </div>

        <div class="settings-tabs">
          <button class="tab-btn active" data-tab="api">API Keys</button>
          <button class="tab-btn" data-tab="model">Model</button>
          <button class="tab-btn" data-tab="prompt">System Prompt</button>
          <button class="tab-btn" data-tab="data">Data</button>
        </div>

        <div class="settings-content">
          ${this.renderAPITab()}
          ${this.renderModelTab()}
          ${this.renderPromptTab()}
          ${this.renderDataTab()}
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    this.modal = modal;
    this.attachEventListeners();
  }

  renderAPITab() {
    const geminiKey = settings.getApiKey('gemini') || '';
    const openaiKey = settings.getApiKey('openai') || '';
    
    return `
      <div class="tab-content active" data-tab="api">
        <div class="setting-group">
          <h3>✅ API Keys Pre-Configured</h3>
          <p>Your API keys are already set up and ready to use!</p>
          
          <div style="background: rgba(34, 197, 94, 0.1); border: 1px solid rgba(34, 197, 94, 0.3); border-radius: 8px; padding: 12px; margin: 16px 0;">
            <p style="margin: 0; color: #22c55e;">
              ✓ Gemini API: Configured
            </p>
          </div>
        </div>

        <div class="setting-group">
          <label>Update Gemini API Key (Optional)</label>
          <input type="password" id="geminiKey" value="${geminiKey.substring(0, 20)}..." placeholder="AIzaSy...">
          <small>Current key is working. Only change if you want to use a different key.</small>
        </div>

        <button class="save-btn" id="saveAPIKeys">Update API Keys</button>
      </div>
    `;
  }

  renderModelTab() {
    const currentProvider = settings.getCurrentProvider();
    const currentModel = settings.settings.model || CONFIG.providers[currentProvider].defaultModel;
    
    return `
      <div class="tab-content" data-tab="model">
        <div class="setting-group">
          <label>AI Mode</label>
          <select id="providerSelect">
            <option value="gemini" selected>🚀 CyberNine Ultra (Gemini - Free)</option>
          </select>
          <small>Ultra mode uses real AI intelligence via Gemini.</small>
        </div>

        <div class="setting-group" id="modelGroup">
          <label>Model</label>
          <select id="modelSelect">
            ${this.renderModelOptions(currentProvider, currentModel)}
          </select>
        </div>

        <div class="setting-group" id="tempGroup">
          <label>Temperature: <span id="tempValue">${settings.settings.temperature || 0.7}</span></label>
          <input type="range" id="temperature" min="0" max="1" step="0.1" value="${settings.settings.temperature || 0.7}">
          <small>Lower = more focused, Higher = more creative</small>
        </div>

        <div class="setting-divider"></div>

        <div class="setting-group">
          <label>Voice Engine</label>
          <select id="ttsEngineSelect">
            <option value="native" ${settings.settings.ttsEngine === 'native' ? 'selected' : ''}>Standard Browser Voice</option>
            <option value="voxcpm" ${settings.settings.ttsEngine === 'voxcpm' ? 'selected' : ''}>VoxCPM (High Fidelity local)</option>
          </select>
          <small>VoxCPM requires the local TTS server to be running.</small>
        </div>

        <button class="save-btn" id="saveModel">Save Model Settings</button>
      </div>
    `;
  }

  renderModelOptions(provider, currentModel) {
    const models = CONFIG.providers[provider].models;
    return models.map(model => 
      `<option value="${model}" ${model === currentModel ? 'selected' : ''}>${model}</option>`
    ).join('');
  }

  renderPromptTab() {
    const systemPrompt = settings.getSystemPrompt();
    
    return `
      <div class="tab-content" data-tab="prompt">
        <div class="setting-group">
          <label>System Prompt</label>
          <textarea id="systemPrompt" rows="12">${systemPrompt}</textarea>
          <small>This defines how CyberNine behaves and what it knows about you</small>
        </div>

        <div class="prompt-actions">
          <button class="secondary-btn" id="resetPrompt">Reset to Default</button>
          <button class="save-btn" id="savePrompt">Save Prompt</button>
        </div>
      </div>
    `;
  }

  renderDataTab() {
    return `
      <div class="tab-content" data-tab="data">
        <div class="setting-group">
          <h3>Export Data</h3>
          <p>Download all your conversations and settings</p>
          <button class="secondary-btn" id="exportData">📥 Export All Data</button>
        </div>

        <div class="setting-group">
          <h3>Import Data</h3>
          <p>Restore conversations from a backup file</p>
          <input type="file" id="importFile" accept=".json" style="display: none;">
          <button class="secondary-btn" id="importData">📤 Import Data</button>
        </div>

        <div class="setting-group danger-zone">
          <h3>⚠️ Danger Zone</h3>
          <p>Clear all conversations and data (cannot be undone)</p>
          <button class="danger-btn" id="clearAllData">🗑️ Clear All Data</button>
        </div>
      </div>
    `;
  }

  attachEventListeners() {
    // Close button
    const closeBtn = this.modal.querySelector('#closeSettings');
    const overlay = this.modal.querySelector('#settingsOverlay');
    closeBtn.addEventListener('click', () => this.close());
    overlay.addEventListener('click', () => this.close());

    // Tab switching
    const tabBtns = this.modal.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
    });

    // API Keys
    const saveAPIBtn = this.modal.querySelector('#saveAPIKeys');
    if (saveAPIBtn) {
      saveAPIBtn.addEventListener('click', () => this.saveAPIKeys());
    }

    // Model settings
    const providerSelect = this.modal.querySelector('#providerSelect');
    const saveModelBtn = this.modal.querySelector('#saveModel');
    const tempSlider = this.modal.querySelector('#temperature');
    
    if (providerSelect) {
      providerSelect.addEventListener('change', (e) => this.updateModelOptions(e.target.value));
    }
    
    if (tempSlider) {
      tempSlider.addEventListener('input', (e) => {
        this.modal.querySelector('#tempValue').textContent = e.target.value;
      });
    }
    
    if (saveModelBtn) {
      saveModelBtn.addEventListener('click', () => this.saveModelSettings());
    }

    // System prompt
    const savePromptBtn = this.modal.querySelector('#savePrompt');
    const resetPromptBtn = this.modal.querySelector('#resetPrompt');
    
    if (savePromptBtn) {
      savePromptBtn.addEventListener('click', () => this.saveSystemPrompt());
    }
    
    if (resetPromptBtn) {
      resetPromptBtn.addEventListener('click', () => this.resetSystemPrompt());
    }

    // Data management
    const exportBtn = this.modal.querySelector('#exportData');
    const importBtn = this.modal.querySelector('#importData');
    const clearBtn = this.modal.querySelector('#clearAllData');
    const importFile = this.modal.querySelector('#importFile');
    
    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.exportData());
    }
    
    if (importBtn) {
      importBtn.addEventListener('click', () => importFile.click());
    }
    
    if (importFile) {
      importFile.addEventListener('change', (e) => this.importData(e.target.files[0]));
    }
    
    if (clearBtn) {
      clearBtn.addEventListener('click', () => this.clearAllData());
    }
  }

  switchTab(tabName) {
    // Update tab buttons
    this.modal.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Update tab content
    this.modal.querySelectorAll('.tab-content').forEach(content => {
      content.classList.toggle('active', content.dataset.tab === tabName);
    });
  }

  saveAPIKeys() {
    const geminiKey = this.modal.querySelector('#geminiKey').value.trim();

    if (geminiKey) settings.setApiKey('gemini', geminiKey);

    this.showNotification('✅ API keys saved!');
  }

  updateModelOptions(provider) {
    const modelSelect = this.modal.querySelector('#modelSelect');
    const modelGroup = this.modal.querySelector('#modelGroup');
    const tempGroup = this.modal.querySelector('#tempGroup');
    const currentModel = CONFIG.providers[provider].defaultModel;
    
    modelSelect.innerHTML = this.renderModelOptions(provider, currentModel);
    
    // Always show model and temperature for online modes
    modelGroup.style.display = 'block';
    tempGroup.style.display = 'block';
  }

  saveModelSettings() {
    const provider = this.modal.querySelector('#providerSelect').value;
    const model = this.modal.querySelector('#modelSelect').value;
    const temperature = parseFloat(this.modal.querySelector('#temperature').value);
    const ttsEngine = this.modal.querySelector('#ttsEngineSelect').value;

    settings.saveSettings({ provider, model, temperature, ttsEngine });
    this.showNotification('✅ Model settings saved!');
  }

  saveSystemPrompt() {
    const prompt = this.modal.querySelector('#systemPrompt').value;
    settings.setSystemPrompt(prompt);
    this.showNotification('✅ System prompt saved!');
  }

  resetSystemPrompt() {
    const defaultPrompt = CONFIG.defaults.systemPrompt;
    this.modal.querySelector('#systemPrompt').value = defaultPrompt;
    settings.setSystemPrompt(defaultPrompt);
    this.showNotification('✅ Reset to default prompt');
  }

  async exportData() {
    try {
      // Get storage service from main.js (we'll need to pass it)
      const data = await window.cybernineStorage.exportData();
      
      // Create download
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cybernine-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      this.showNotification('📥 Data exported successfully!');
    } catch (error) {
      console.error('Export error:', error);
      this.showNotification('❌ Export failed: ' + error.message);
    }
  }

  async importData(file) {
    if (!file) return;
    
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      await window.cybernineStorage.importData(data);
      
      this.showNotification('📤 Data imported! Refreshing...');
      
      // Reload page to show imported data
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (error) {
      console.error('Import error:', error);
      this.showNotification('❌ Import failed: ' + error.message);
    }
  }

  async clearAllData() {
    if (confirm('⚠️ Are you sure? This will delete ALL conversations and cannot be undone!')) {
      try {
        await window.cybernineStorage.clearAll();
        this.showNotification('🗑️ All data cleared! Refreshing...');
        
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (error) {
        console.error('Clear error:', error);
        this.showNotification('❌ Clear failed: ' + error.message);
      }
    }
  }

  showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'settings-notification';
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => notification.classList.add('show'), 10);
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 300);
    }, 2000);
  }
}
