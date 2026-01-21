
import { KnowledgeTypes, validateSchema } from './schema.js';

/**
 * Schema Mapper
 * 
 * RESPONSIBILITY:
 * - Convert raw extracted data into strict v2 Schema objects.
 * - Generate deterministic IDs.
 * - Ensure all fields are present and valid.
 * - Map "loose" types to strict Universal Knowledge Types.
 */

export class SchemaMapper {

  /**
   * Maps a raw extraction object to a valid Schema object.
   * @param {object} rawItem - The item from FactExtractor.
   * @param {string} domain - The target domain (e.g., 'consumer_tech').
   * @returns {object|null} - Validated schema object or null.
   */
  static mapToSchema(rawItem, domain) {
    if (!rawItem || !domain) return null;

    let schemaItem = null;
    const baseId = this.generateId(domain, rawItem.term || rawItem.entity || 'unknown');

    switch (rawItem.type) {
      case 'definition':
      case 'is_a':
        schemaItem = {
          id: `def_${baseId}`,
          type: KnowledgeTypes.DEFINITION,
          domain: domain,
          term: rawItem.term || rawItem.entity,
          content: rawItem.content || rawItem.value,
          tags: rawItem.tags || [],
          confidence: rawItem.confidence || 0.8
        };
        break;

      case 'rule':
      case 'pattern':
        schemaItem = {
          id: `rule_${baseId}_${Date.now().toString().slice(-4)}`,
          type: KnowledgeTypes.RULE,
          domain: domain,
          if: Array.isArray(rawItem.if) ? rawItem.if : [rawItem.if],
          then: rawItem.then,
          confidence: rawItem.confidence || 0.7,
          source: rawItem.source
        };
        break;

      case 'spec':
      case 'fact':
        // Specs are often just facts/definitions or attribute values
        schemaItem = {
          id: `fact_${baseId}_${Date.now().toString().slice(-4)}`,
          type: KnowledgeTypes.DEFINITION, // Store specs as atomic definitions or extended attributes
          domain: domain,
          term: rawItem.entity,
          content: `${rawItem.attribute}: ${rawItem.value}`,
          tags: ['spec', rawItem.attribute],
          confidence: rawItem.confidence || 0.9
        };
        break;
        
      case 'procedure':
        schemaItem = {
          id: `proc_${baseId}`,
          type: KnowledgeTypes.PROCEDURE,
          domain: domain,
          term: rawItem.term,
          steps: rawItem.steps,
          confidence: rawItem.confidence || 0.85
        };
        break;

      default:
        // Default to a definition if structure allows, else null
        if (rawItem.entity && rawItem.value) {
            schemaItem = {
                id: `gen_${baseId}_${Date.now().slice(-4)}`,
                type: KnowledgeTypes.DEFINITION,
                domain: domain,
                term: rawItem.entity,
                content: rawItem.value,
                confidence: 0.5
            }
        }
        break;
    }

    if (schemaItem && validateSchema(schemaItem)) {
      schemaItem.timestamp = Date.now();
      return schemaItem;
    } else {
      console.warn('[SchemaMapper] Validation failed for item:', rawItem);
      return null;
    }
  }

  static generateId(domain, term) {
    return `${domain}_${term.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
  }
}
