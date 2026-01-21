// ==========================================
// CYBERNINE NPLA — KNOWLEDGE GRAPH
// ==========================================

/**
 * Knowledge Graph
 * Manages associations between concepts, topics, and facts.
 * Enables context-aware reasoning.
 */

export class KnowledgeGraph {
  constructor(memoryManager) {
    this.memory = memoryManager;
    this.graph = {
      nodes: new Map(),
      edges: []
    };
  }

  /**
   * Add a node to the graph
   */
  addNode(id, data) {
    this.graph.nodes.set(id, {
      id,
      ...data,
      timestamp: Date.now()
    });
  }

  /**
   * Add an edge (relationship) between nodes
   */
  addEdge(from, to, type, weight = 1.0) {
    this.graph.edges.push({
      from,
      to,
      type,
      weight,
      timestamp: Date.now()
    });
  }

  /**
   * Find related concepts
   */
  findRelated(nodeId, maxDepth = 2) {
    const visited = new Set();
    const related = [];

    const traverse = (currentId, depth) => {
      if (depth > maxDepth || visited.has(currentId)) return;
      visited.add(currentId);

      const edges = this.graph.edges.filter(e => 
        e.from === currentId || e.to === currentId
      );

      for (const edge of edges) {
        const nextId = edge.from === currentId ? edge.to : edge.from;
        const node = this.graph.nodes.get(nextId);
        
        if (node) {
          related.push({
            node,
            relationship: edge.type,
            distance: depth,
            weight: edge.weight
          });
          traverse(nextId, depth + 1);
        }
      }
    };

    traverse(nodeId, 1);
    return related.sort((a, b) => b.weight - a.weight);
  }

  /**
   * Build graph from knowledge base
   */
  async buildFromKnowledge() {
    // This would analyze knowledge entries and create associations
    // For now, we'll create some basic associations

    // Example: Link related physics concepts
    this.addNode('ohms_law', { type: 'concept', domain: 'physics' });
    this.addNode('voltage', { type: 'concept', domain: 'physics' });
    this.addNode('current', { type: 'concept', domain: 'physics' });
    this.addNode('resistance', { type: 'concept', domain: 'physics' });

    this.addEdge('ohms_law', 'voltage', 'uses', 0.9);
    this.addEdge('ohms_law', 'current', 'uses', 0.9);
    this.addEdge('ohms_law', 'resistance', 'uses', 0.9);
    this.addEdge('voltage', 'current', 'affects', 0.8);

    // Example: Link programming concepts
    this.addNode('loops', { type: 'concept', domain: 'programming' });
    this.addNode('python', { type: 'language', domain: 'programming' });
    this.addNode('iteration', { type: 'concept', domain: 'programming' });

    this.addEdge('loops', 'python', 'implemented_in', 0.8);
    this.addEdge('loops', 'iteration', 'enables', 0.9);
  }

  /**
   * Get context for a query
   */
  getContext(topics) {
    const context = {
      relatedConcepts: [],
      suggestedTopics: [],
      prerequisites: []
    };

    for (const topic of topics) {
      const related = this.findRelated(topic, 1);
      context.relatedConcepts.push(...related);
    }

    return context;
  }
}
