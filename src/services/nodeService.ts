import { NodeCard, TaskNode, DecisionNode, NodeRow } from '../types/questn';
import { getDb } from '../db/sqlite';
import { generateNodeId } from '../utils/idGenerator';
import { NotFoundError, ValidationError } from '../errors/customErrors';
import { toDbRow, fromDbRow } from '../utils/dataConverters';

const nodeCache = new Map<string, NodeCard | TaskNode | DecisionNode>();

export class NodeService {
  /**
   * Creates a new NodeCard, TaskNode, or DecisionNode (atomic with transaction)
   */
  static async createNode(nodeData: Partial<NodeCard | TaskNode | DecisionNode>, userId?: string): Promise<NodeCard | TaskNode | DecisionNode> {
    if (!nodeData.kinds) {
      throw new ValidationError('Node kinds are required');
    }
    if (!userId) {
      throw new ValidationError('User ID is required for node creation');
    }
    const db = await getDb();

    // Build a base node with required fields
    const baseNode: NodeCard = {
      id: generateNodeId(nodeData.kinds[0]),
      level: nodeData.level || 'mid',
      weight: nodeData.weight ?? 0.5,
      content: nodeData.content || '',
      meta: {
        title: nodeData.meta?.title || '',
        summary: nodeData.meta?.summary,
        tokens: nodeData.meta?.tokens,
        createdAt: new Date(),
        updatedAt: new Date(),
        owner: userId,
        tags: nodeData.meta?.tags || [],
      },
      embeds: nodeData.embeds || [],
      backside: nodeData.backside || { prompts: [], negativePrompts: [], variables: {} },
      children: nodeData.children || [],
      parent: nodeData.parent || undefined,
      status: nodeData.status || 'draft',
      kinds: nodeData.kinds,
    };
    // If TaskNode
    let newNode: NodeCard | TaskNode | DecisionNode = baseNode;
    if ('task' in nodeData && nodeData.task) {
      newNode = {
        ...baseNode,
        task: nodeData.task
      } as TaskNode;
    }
    // If DecisionNode
    if ('choices' in nodeData && nodeData.choices) {
      newNode = {
        ...baseNode,
        choices: nodeData.choices,
        selection: (nodeData as any).selection,
        customText: (nodeData as any).customText,
        routes: (nodeData as any).routes || {},
      } as DecisionNode;
    }

    const dbRow = toDbRow(newNode);

    await db.run('BEGIN TRANSACTION');
    try {
      // Insert into core_nodes
      await db.run(
        `INSERT INTO core_nodes (id, level, weight, content, embeds, meta, backside, children, parent, status, kinds)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        dbRow.id, dbRow.level, dbRow.weight, dbRow.content, dbRow.embeds, dbRow.meta, dbRow.backside,
        dbRow.children, dbRow.parent, dbRow.status, dbRow.kinds
      );

      // If TaskNode, insert into task_nodes
      if ('task' in newNode) {
        await db.run(
          `INSERT INTO task_nodes (node_id, task_start, task_due, task_effort, task_assignees, task_priority, task_status, task_deps)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          dbRow.id, dbRow.task_start, dbRow.task_due, dbRow.task_effort, dbRow.task_assignees,
          dbRow.task_priority, dbRow.task_status, dbRow.task_deps
        );
      }

      // If DecisionNode, insert into decision_nodes
      if ('choices' in newNode) {
        await db.run(
          `INSERT INTO decision_nodes (node_id, choices, selection, custom_text, routes)
           VALUES (?, ?, ?, ?, ?)`,
          dbRow.id, dbRow.choices, dbRow.selection, dbRow.customText, dbRow.routes
        );
      }

      await db.run('COMMIT');
      nodeCache.set(newNode.id, newNode);
      return newNode;
    } catch (err) {
      await db.run('ROLLBACK');
      throw err;
    }
  }

  /**
   * Retrieves a single NodeCard by ID (with cache)
   */
  static async getNodeById(id: string): Promise<NodeCard | TaskNode | DecisionNode> {
    if (nodeCache.has(id)) {
      return nodeCache.get(id)!;
    }
    const db = await getDb();
    const row = await db.get('SELECT * FROM core_nodes WHERE id = ?', id);
    if (!row) throw new NotFoundError('Node not found');
    // Join with task_nodes and decision_nodes
    const taskRow = await db.get('SELECT * FROM task_nodes WHERE node_id = ?', id);
    const decisionRow = await db.get('SELECT * FROM decision_nodes WHERE node_id = ?', id);
    const fullRow = { ...row, ...taskRow, ...decisionRow };
    const node = fromDbRow(fullRow);
    nodeCache.set(id, node);
    return node;
  }

  /**
   * Retrieves all nodes with optional filtering and pagination
   */
  static async getNodes(filters?: { kind?: string; status?: string; limit?: number; offset?: number }): Promise<(NodeCard | TaskNode | DecisionNode)[]> {
    const db = await getDb();
    let sql = 'SELECT * FROM core_nodes';
    const params: any[] = [];
    const conditions: string[] = [];
    if (filters?.kind) {
      conditions.push('kinds LIKE ?');
      params.push(`%"${filters.kind}"%`);
    }
    if (filters?.status) {
      conditions.push('status = ?');
      params.push(filters.status);
    }
    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    if (filters?.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }
    if (filters?.offset) {
      sql += ' OFFSET ?';
      params.push(filters.offset);
    }
    const rows = await db.all(sql, ...params);
    // For each row, join with task_nodes and decision_nodes
    const nodes: (NodeCard | TaskNode | DecisionNode)[] = [];
    for (const row of rows) {
      const taskRow = await db.get('SELECT * FROM task_nodes WHERE node_id = ?', row.id);
      const decisionRow = await db.get('SELECT * FROM decision_nodes WHERE node_id = ?', row.id);
      const fullRow = { ...row, ...taskRow, ...decisionRow };
      const node = fromDbRow(fullRow);
      nodeCache.set(row.id, node);
      nodes.push(node);
    }
    return nodes;
  }

  /**
   * Updates a NodeCard by ID (atomic transaction, cache invalidation)
   */
  static async updateNode(id: string, nodeData: Partial<NodeCard | TaskNode | DecisionNode>, userId?: string): Promise<NodeCard | TaskNode | DecisionNode> {
    const db = await getDb();
    const existing = await this.getNodeById(id);
    if (userId && existing.meta.owner !== userId) {
      throw new ValidationError('Unauthorized: You do not own this node');
    }
    const updatedNode: any = {
      ...existing,
      ...nodeData,
      meta: {
        ...existing.meta,
        ...nodeData.meta,
        updatedAt: new Date(),
      },
      backside: {
        ...existing.backside,
        ...nodeData.backside,
      },
    };
    const dbRow = toDbRow(updatedNode);

    await db.run('BEGIN TRANSACTION');
    try {
      // Update core_nodes
      await db.run(
        `UPDATE core_nodes SET level = ?, weight = ?, content = ?, embeds = ?, meta = ?, backside = ?, children = ?, parent = ?, status = ?, kinds = ? WHERE id = ?`,
        dbRow.level, dbRow.weight, dbRow.content, dbRow.embeds, dbRow.meta, dbRow.backside,
        dbRow.children, dbRow.parent, dbRow.status, dbRow.kinds, id
      );
      // Update or insert task_nodes
      if ('task' in updatedNode) {
        const exists = await db.get('SELECT 1 FROM task_nodes WHERE node_id = ?', id);
        if (exists) {
          await db.run(
            `UPDATE task_nodes SET task_start = ?, task_due = ?, task_effort = ?, task_assignees = ?, task_priority = ?, task_status = ?, task_deps = ? WHERE node_id = ?`,
            dbRow.task_start, dbRow.task_due, dbRow.task_effort, dbRow.task_assignees,
            dbRow.task_priority, dbRow.task_status, dbRow.task_deps, id
          );
        } else {
          await db.run(
            `INSERT INTO task_nodes (node_id, task_start, task_due, task_effort, task_assignees, task_priority, task_status, task_deps)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            dbRow.id, dbRow.task_start, dbRow.task_due, dbRow.task_effort, dbRow.task_assignees,
            dbRow.task_priority, dbRow.task_status, dbRow.task_deps
          );
        }
      }
      // Update or insert decision_nodes
      if ('choices' in updatedNode) {
        const exists = await db.get('SELECT 1 FROM decision_nodes WHERE node_id = ?', id);
        if (exists) {
          await db.run(
            `UPDATE decision_nodes SET choices = ?, selection = ?, custom_text = ?, routes = ? WHERE node_id = ?`,
            dbRow.choices, dbRow.selection, dbRow.customText, dbRow.routes, id
          );
        } else {
          await db.run(
            `INSERT INTO decision_nodes (node_id, choices, selection, custom_text, routes)
             VALUES (?, ?, ?, ?, ?)`,
            dbRow.id, dbRow.choices, dbRow.selection, dbRow.customText, dbRow.routes
          );
        }
      }
      await db.run('COMMIT');
      nodeCache.delete(id);
      return updatedNode;
    } catch (err) {
      await db.run('ROLLBACK');
      throw err;
    }
  }

  /**
   * Deletes a NodeCard by ID (atomic, cache invalidation)
   */
  static async deleteNode(id: string, userId?: string): Promise<void> {
    const db = await getDb();
    const existing = await this.getNodeById(id);
    if (userId && existing.meta.owner !== userId) {
      throw new ValidationError('Unauthorized: You do not own this node');
    }
    await db.run('BEGIN TRANSACTION');
    try {
      await db.run('DELETE FROM core_nodes WHERE id = ?', id);
      await db.run('COMMIT');
      nodeCache.delete(id);
    } catch (err) {
      await db.run('ROLLBACK');
      throw err;
    }
  }
}