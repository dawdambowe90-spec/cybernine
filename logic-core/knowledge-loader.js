
/**
 * Knowledge Loader
 * Responsible for seeding the offline knowledge base with structured data.
 * recursively scans logic-core/knowledge/*.json
 */
export class KnowledgeLoader {
  constructor(memoryManager) {
    this.memory = memoryManager;
  }

  /**
   * Recursively load all Knowledge Modules
   */
  async loadAllKnowledge() {
    console.log('[KnowledgeLoader] Scanning knowledge graph...');
    
    // Vite glob import to find all JSONs in knowledge subdirectories
    const modules = import.meta.glob('./knowledge/**/*.json', { eager: true });
    
    let fileCount = 0;
    
    for (const path in modules) {
      // path example: "./knowledge/business/marketing.json"
      const jsonData = modules[path].default || modules[path]; // Handle ES module JSON import
      
      // Infer domain from directory structure
      const domainMatch = path.match(/knowledge\/([^\/]+)\//);
      const inferredDomain = domainMatch ? domainMatch[1] : 'general';
      
      // Use filename as a label
      const filename = path.split('/').pop().replace('.json', '');

      if (Array.isArray(jsonData)) {
        console.log(`[KnowledgeLoader] Loading ${filename} into ${inferredDomain}...`);
        await this.loadDomain(inferredDomain, jsonData);
        fileCount++;
      }
    }
    
    console.log(`[KnowledgeLoader] Knowledge Graph populated from ${fileCount} modules.`);
  }

  /**
   * Helper to load a specific domain array
   */
  async loadDomain(domainName, dataArray) {
    let count = 0;
    for (const item of dataArray) {
      const key = item.id;
      // Ensure 'domain' is set (default to folder name if missing)
      if (!item.domain) item.domain = domainName;
      
      await this.memory.saveKnowledge(key, item);
      count++;
    }
  }
}
