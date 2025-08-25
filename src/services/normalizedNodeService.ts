import { NodeCard, TaskNode, DecisionNode, NodeRow } from '../types/questn';
import db from '../db/sqlite';
import { generateNodeId } from '../utils/idGenerator';
import { NotFoundError, ValidationError, DatabaseError } from '../errors/customErrors';

// Helper function to parse node from joined database rows
const parseNodeFromJoinedRow = (row: any): NodeCard | TaskNode | DecisionNode => {
  const baseNode: NodeCard = {
    id: row.id,
    level: row.level as any,
    weight: row.weight,
    content: row.content,
    embeds: JSON.parse(row.embeds),
    meta: JSON.parse(row.meta),
    backside: JSON.parse(row.backside),
    children: JSON.parse(row.children),
    parent: row.parent || undefined,
    status: row.status as any,
    kinds: JSON.parse(row.kinds),
  };

  // Check if it's a TaskNode
  if (row.task_priority) {
    const taskNode: TaskNode = {
      ...baseNode,
      task: {
        start: row.task_start ? new Date(row.task_start) : undefined,
        due: row.task_due ? new Date(row.task_due) : undefined,
        effort: row.task_effort as any,
        assignees: JSON.parse(row.task_assignees || '[]'),
        priority: row.task_priority as any,
        status: row.task_status as any,
        deps: JSON.parse(row.task_deps || '[]'),
      },
    };
    return taskNode;
  }

  // Check if it's a DecisionNode
  if (row.choices) {
    const decisionNode: DecisionNode = {
      ...baseNode,
      choices: JSON.parse(row.choices),
      selection: row.selection as any,
      customText: row.custom_text || undefined,
      routes: JSON.parse(row.routes || '{}'),
    };
    return decisionNode;
  }

  return baseNode;
};

// Type guard functions
const isTaskNode = (node: any): node is TaskNode => {
  return 'task' in node;
};

const isDecisionNode = (node: any): node is DecisionNode => {
  return 'choices' in node;
};

export class NormalizedNodeService {
  /**
   * Creates a new NodeCard, TaskNode, or DecisionNode using transactions
   */
  static async createNode(nodeData: Partial<NodeCard | TaskNode | DecisionNode>): Promise<NodeCard | TaskNode | DecisionNode> {
    if (!nodeData.kinds) {
      throw new ValidationError('Node kinds are required');
    }

    const newNode: any = {
      ...nodeData,
      id: nodeData.id || generateNodeId(nodeData.kinds[0]),
      meta: {
        title: nodeData.meta?.title || '',
        ...nodeData.meta,
        createdAt: new Date(),
        updatedAt: new Date(),
        owner: nodeData.meta?.owner || 'system',
        tags: nodeData.meta?.tags || [],
      },
      embeds: nodeData.embeds || [],
      backside: nodeData.backside || { prompts: [], negativePrompts: [], variables: {} },
      children: nodeData.children || [],
      parent: nodeData.parent || null,
      level: nodeData.level || 'mid',
      weight: nodeData.weight ?? 0.5,
      content: nodeData.content || '',
      status: nodeData.status || 'draft',
    };

    return new Promise((resolve, reject) => {
      // Start transaction
      db.serialize(() => {
        db.run('BEGIN TRANSACTION', (err) => {
          if (err) {
            return reject(new DatabaseError(`Failed to start transaction: ${err.message}`));
          }

          // Insert into core_nodes table
          const coreNodeSql = `
            INSERT INTO core_nodes (
              id, level, weight, content, embeds, meta, backside, 
              children, parent, status, kinds
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `;

          const coreNodeValues = [
            newNode.id,
            newNode.level,
            newNode.weight,
            newNode.content,
            JSON.stringify(newNode.embeds),
            JSON.stringify(newNode.meta),
            JSON.stringify(newNode.backside),
            JSON.stringify(newNode.children),
            newNode.parent,
            newNode.status,
            JSON.stringify(newNode.kinds),
          ];

          db.run(coreNodeSql, coreNodeValues, function(coreErr: Error | null) {
            if (coreErr) {
              return db.run('ROLLBACK', () => {
                reject(new DatabaseError(`Error creating core node: ${coreErr.message}`));
              });
            }

            // If it's a TaskNode, insert into task_nodes table
            if (isTaskNode(newNode)) {
              const taskNodeSql = `
                INSERT INTO task_nodes (
                  node_id, task_start, task_due, task_effort, 
                  task_assignees, task_priority, task_status, task_deps
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
              `;

              const taskNodeValues = [
                newNode.id,
                newNode.task.start ? newNode.task.start.toISOString() : null,
                newNode.task.due ? newNode.task.due.toISOString() : null,
                newNode.task.effort || null,
                JSON.stringify(newNode.task.assignees || []),
                newNode.task.priority,
                newNode.task.status,
                JSON.stringify(newNode.task.deps || []),
              ];

              db.run(taskNodeSql, taskNodeValues, function(taskErr: Error | null) {
                if (taskErr) {
                  return db.run('ROLLBACK', () => {
                    reject(new DatabaseError(`Error creating task node: ${taskErr.message}`));
                  });
                }
                db.run('COMMIT', () => {
                  resolve(newNode);
                });
              });
            }
            // If it's a DecisionNode, insert into decision_nodes table
            else if (isDecisionNode(newNode)) {
              const decisionNodeSql = `
                INSERT INTO decision_nodes (
                  node_id, choices, selection, custom_text, routes
                ) VALUES (?, ?, ?, ?, ?)
              `;

              const decisionNodeValues = [
                newNode.id,
                JSON.stringify(newNode.choices),
                newNode.selection || null,
                newNode.customText || null,
                JSON.stringify(newNode.routes || {}),
              ];

              db.run(decisionNodeSql, decisionNodeValues, function(decisionErr: Error | null) {
                if (decisionErr) {
                  return db.run('ROLLBACK', () => {
                    reject(new DatabaseError(`Error creating decision node: ${decisionErr.message}`));
                  });
                }
                db.run('COMMIT', () => {
                  resolve(newNode);
                });
              });
            }
            // Otherwise, it's just a basic NodeCard
            else {
              db.run('COMMIT', () => {
                resolve(newNode);
              });
            }
          });
        });
      });
    });
  }

  /**
   * Retrieves a single NodeCard by ID with proper joins
   */
  static async getNodeById(id: string): Promise<NodeCard | TaskNode | DecisionNode> {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          cn.*,
          tn.task_start, tn.task_due, tn.task_effort, tn.task_assignees,
          tn.task_priority, tn.task_status, tn.task_deps,
          dn.choices, dn.selection, dn.custom_text, dn.routes
        FROM core_nodes cn
        LEFT JOIN task_nodes tn ON cn.id = tn.node_id
        LEFT JOIN decision_nodes dn ON cn.id = dn.node_id
        WHERE cn.id = ?
      `;

      db.get(sql, [id], (err: Error | null, row: any) => {
        if (err) {
          reject(new DatabaseError(`Error retrieving node: ${err.message}`));
        } else if (!row) {
          reject(new NotFoundError('Node not found'));
        } else {
          try {
            const parsedNode = parseNodeFromJoinedRow(row);
            resolve(parsedNode);
          } catch (parseError) {
            reject(new DatabaseError(`Error parsing node data: ${(parseError as Error).message}`));
          }
        }
      });
    });
  }

  /**
   * Retrieves all nodes with optional filtering and pagination
   */
  static async getNodes(filters?: { 
    kind?: string; 
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<(NodeCard | TaskNode | DecisionNode)[]> {
    return new Promise((resolve, reject) => {
      let sql = `
        SELECT 
          cn.*,
          tn.task_start, tn.task_due, tn.task_effort, tn.task_assignees,
          tn.task_priority, tn.task_status, tn.task_deps,
          dn.choices, dn.selection, dn.custom_text, dn.routes
        FROM core_nodes cn
        LEFT JOIN task_nodes tn ON cn.id = tn.node_id
        LEFT JOIN decision_nodes dn ON cn.id = dn.node_id
      `;
      const params: any[] = [];

      const conditions: string[] = [];
      if (filters?.kind) {
        conditions.push('cn.kinds LIKE ?');
        params.push(`%"${filters.kind}"%`);
      }

      if (filters?.status) {
        conditions.push('cn.status = ?');
        params.push(filters.status);
      }

      if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
      }

      // Add pagination
      if (filters?.limit) {
        sql += ' LIMIT ?';
        params.push(filters.limit);
      }

      if (filters?.offset) {
        sql += ' OFFSET ?';
        params.push(filters.offset);
      }

      db.all(sql, params, (err: Error | null, rows: any[]) => {
        if (err) {
          reject(new DatabaseError(`Error retrieving nodes: ${err.message}`));
        } else {
          try {
            const nodes = rows.map(row => parseNodeFromJoinedRow(row));
            resolve(nodes);
          } catch (parseError) {
            reject(new DatabaseError(`Error parsing nodes data: ${(parseError as Error).message}`));
          }
        }
      });
    });
  }

  /**
   * Updates a NodeCard by ID using transactions
   */
  static async updateNode(id: string, nodeData: Partial<NodeCard | TaskNode | DecisionNode>): Promise<NodeCard | TaskNode | DecisionNode> {
    return new Promise((resolve, reject) => {
      // First get the existing node
      this.getNodeById(id)
        .then(existingNode => {
          // Merge new data over existing data
          const updatedNode: any = {
            ...existingNode,
            ...nodeData,
            meta: {
              ...existingNode.meta,
              ...nodeData.meta,
              updatedAt: new Date(),
            },
            backside: {
              ...existingNode.backside,
              ...nodeData.backside,
            },
          };

          // Handle task properties
          if ('task' in nodeData && isTaskNode(updatedNode)) {
            updatedNode.task = {
              ...updatedNode.task,
              ...nodeData.task,
            };
          }

          // Handle decision properties
          if ('choices' in nodeData && isDecisionNode(updatedNode)) {
            updatedNode.choices = {
              ...updatedNode.choices,
              ...nodeData.choices,
            };
          }
          if ('routes' in nodeData && isDecisionNode(updatedNode)) {
            updatedNode.routes = {
              ...updatedNode.routes,
              ...nodeData.routes,
            };
          }

          // Start transaction
          db.serialize(() => {
            db.run('BEGIN TRANSACTION', (err) => {
              if (err) {
                return reject(new DatabaseError(`Failed to start transaction: ${err.message}`));
              }

              // Update core_nodes table
              const coreNodeSql = `
                UPDATE core_nodes SET 
                  level = ?, weight = ?, content = ?, embeds = ?, meta = ?, 
                  backside = ?, children = ?, parent = ?, status = ?, kinds = ?
                WHERE id = ?
              `;

              const coreNodeValues = [
                updatedNode.level,
                updatedNode.weight,
                updatedNode.content,
                JSON.stringify(updatedNode.embeds),
                JSON.stringify(updatedNode.meta),
                JSON.stringify(updatedNode.backside),
                JSON.stringify(updatedNode.children),
                updatedNode.parent || null,
                updatedNode.status,
                JSON.stringify(updatedNode.kinds),
                id,
              ];

              db.run(coreNodeSql, coreNodeValues, function(coreErr: Error | null) {
                if (coreErr) {
                  return db.run('ROLLBACK', () => {
                    reject(new DatabaseError(`Error updating core node: ${coreErr.message}`));
                  });
                }

                // If it's a TaskNode, update task_nodes table
                if (isTaskNode(updatedNode)) {
                  const taskNodeSql = `
                    UPDATE task_nodes SET 
                      task_start = ?, task_due = ?, task_effort = ?, 
                      task_assignees = ?, task_priority = ?, task_status = ?, task_deps = ?
                    WHERE node_id = ?
                  `;

                  const taskNodeValues = [
                    updatedNode.task.start ? updatedNode.task.start.toISOString() : null,
                    updatedNode.task.due ? updatedNode.task.due.toISOString() : null,
                    updatedNode.task.effort || null,
                    JSON.stringify(updatedNode.task.assignees || []),
                    updatedNode.task.priority,
                    updatedNode.task.status,
                    JSON.stringify(updatedNode.task.deps || []),
                    id,
                  ];

                  db.run(taskNodeSql, taskNodeValues, function(taskErr: Error | null) {
                    if (taskErr) {
                      return db.run('ROLLBACK', () => {
                        reject(new DatabaseError(`Error updating task node: ${taskErr.message}`));
                      });
                    }
                    db.run('COMMIT', () => {
                      resolve(updatedNode);
                    });
                  });
                }
                // If it's a DecisionNode, update decision_nodes table
                else if (isDecisionNode(updatedNode)) {
                  const decisionNodeSql = `
                    UPDATE decision_nodes SET 
                      choices = ?, selection = ?, custom_text = ?, routes = ?
                    WHERE node_id = ?
                  `;

                  const decisionNodeValues = [
                    JSON.stringify(updatedNode.choices),
                    updatedNode.selection || null,
                    updatedNode.customText || null,
                    JSON.stringify(updatedNode.routes || {}),
                    id,
                  ];

                  db.run(decisionNodeSql, decisionNodeValues, function(decisionErr: Error | null) {
                    if (decisionErr) {
                      return db.run('ROLLBACK', () => {
                        reject(new DatabaseError(`Error updating decision node: ${decisionErr.message}`));
                      });
                    }
                    db.run('COMMIT', () => {
                      resolve(updatedNode);
                    });
                  });
                }
                // Otherwise, it's just a basic NodeCard
                else {
                  db.run('COMMIT', () => {
                    resolve(updatedNode);
                  });
                }
              });
            });
          });
        })
        .catch(error => {
          reject(error);
        });
    });
  }

  /**
   * Partially updates a NodeCard by ID (PATCH operation)
   */
  static async patchNode(id: string, nodeData: Partial<NodeCard | TaskNode | DecisionNode>): Promise<NodeCard | TaskNode | DecisionNode> {
    // For PATCH, we only update the fields that are provided
    return this.updateNode(id, nodeData);
  }

  /**
   * Deletes a NodeCard by ID (cascades to task_nodes and decision_nodes)
   */
  static async deleteNode(id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // Due to CASCADE DELETE, we only need to delete from core_nodes
      db.run('DELETE FROM core_nodes WHERE id = ?', [id], function(err: Error | null) {
        if (err) {
          reject(new DatabaseError(`Error deleting node: ${err.message}`));
        } else if (this.changes === 0) {
          reject(new NotFoundError('Node not found'));
        } else {
          resolve();
        }
      });
    });
  }
}