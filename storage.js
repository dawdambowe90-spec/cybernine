// ==========================================
// CYBERNINE — STORAGE SERVICE
// ==========================================

import { CONFIG } from './config.js';

// IndexedDB Storage Manager
export class StorageService {
  constructor() {
    this.dbName = 'CybernineDB';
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

        // Conversations store
        if (!db.objectStoreNames.contains('conversations')) {
          const conversationStore = db.createObjectStore('conversations', { keyPath: 'id' });
          conversationStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Messages store
        if (!db.objectStoreNames.contains('messages')) {
          const messageStore = db.createObjectStore('messages', { keyPath: 'id', autoIncrement: true });
          messageStore.createIndex('conversationId', 'conversationId', { unique: false });
        }
      };
    });
  }

  async saveConversation(conversation) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['conversations'], 'readwrite');
      const store = tx.objectStore('conversations');
      const request = store.put({
        ...conversation,
        timestamp: Date.now()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      request.onerror = () => reject(request.error);
    });
  }

  async getConversations() {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['conversations'], 'readonly');
      const store = tx.objectStore('conversations');
      const index = store.index('timestamp');
      const request = index.getAll();
      request.onsuccess = () => resolve(request.result.reverse());
      request.onerror = () => reject(request.error);
    });
  }

  async deleteConversation(id) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['conversations', 'messages'], 'readwrite');
      const convStore = tx.objectStore('conversations');
      const msgStore = tx.objectStore('messages');
      
      convStore.delete(id);
      
      const index = msgStore.index('conversationId');
      const request = index.getAll(id);
      
      request.onsuccess = () => {
        const messages = request.result;
        messages.forEach(msg => msgStore.delete(msg.id));
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async saveMessages(conversationId, messages) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['messages'], 'readwrite');
      const store = tx.objectStore('messages');
      const index = store.index('conversationId');
      const getRequest = index.getAll(conversationId);
      
      getRequest.onsuccess = () => {
        const existing = getRequest.result;
        existing.forEach(msg => store.delete(msg.id));
        
        messages.forEach(msg => {
          store.add({
            ...msg,
            conversationId
          });
        });
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async getMessages(conversationId) {
    const tx = this.db.transaction(['messages'], 'readonly');
    const store = tx.objectStore('messages');
    const index = store.index('conversationId');
    
    return new Promise((resolve, reject) => {
      const request = index.getAll(conversationId);
      request.onsuccess = () => {
        const messages = request.result.map(({ conversationId, id, ...msg }) => msg);
        resolve(messages);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async exportData() {
    const conversations = await this.getConversations();
    const data = {
      conversations: [],
      exportDate: new Date().toISOString()
    };

    for (const conv of conversations) {
      const messages = await this.getMessages(conv.id);
      data.conversations.push({
        ...conv,
        messages
      });
    }

    return data;
  }

  async importData(data) {
    for (const conv of data.conversations) {
      const { messages, ...conversation } = conv;
      await this.saveConversation(conversation);
      await this.saveMessages(conversation.id, messages);
    }
  }

  async clearAll() {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['conversations', 'messages'], 'readwrite');
      tx.objectStore('conversations').clear();
      tx.objectStore('messages').clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}
