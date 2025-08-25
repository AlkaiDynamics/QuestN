import { Router, Request, Response } from 'express';
import { NodeCard, TaskNode, DecisionNode } from '../types/questn';
import db from '../db/sqlite';

// Define a type for the database row to ensure type safety in the parser
interface NodeRow {
  id: string;
  level: string;
  weight: number;
  content: string;
  embeds: string;
  meta: string;
  backside: string;
  children: string;
  parent?: string | null;
  status: string;
  kinds: string;
  task_start?: string | null;
  task_due?: string | null;
  task_effort?: string | null;
  task_assignees?: string | null;
  task_priority?: string | null;
  task_status?: string | null;
  task_deps?: string | null;
  choices?: string | null;
  selection?: string | null;
  customText?: string | null;
  routes?: string | null;
}

const router = Router();

// --- Helper function for ID generation (for MVP) ---
const generateNodeId = (type: string): string => {
  return `ECS::questn::${type}::${Date.now()}`;
};

// Helper function to parse node from database row
const parseNodeFromRow = (row: NodeRow): NodeCard | TaskNode | DecisionNode => {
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

  // Check if it's a TaskNode by looking for a task-specific field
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

  // Check if it's a DecisionNode by looking for a choices field
  if (row.choices) {
    const decisionNode: DecisionNode = {
      ...baseNode,
      choices: JSON.parse(row.choices),
      selection: row.selection as any,
      customText: row.customText || undefined,
      routes: JSON.parse(row.routes || '{}'),
    };
    return decisionNode;
  }

  return baseNode;
};

// Type guard functions
const isTaskNode = (node: NodeCard | TaskNode | DecisionNode): node is TaskNode => {
  return 'task' in node;
};

const isDecisionNode = (node: NodeCard | TaskNode | DecisionNode): node is DecisionNode => {
  return 'choices' in node;
};

/**
 * @route   POST /nodes
 * @desc    Creates a new NodeCard, TaskNode, or DecisionNode.
 * @access  Public (for MVP)
 */
router.post('/', async (req: Request, res: Response) => {
  const { nodeData } = req.body;
  if (!nodeData || !nodeData.kinds) {
    return res.status(400).json({ message: 'Node data and kinds are required.' });
  }

  try {
    const newNode: NodeCard | TaskNode | DecisionNode = {
      ...nodeData,
      id: generateNodeId(nodeData.kinds[0]),
      meta: {
        ...nodeData.meta,
        createdAt: new Date(),
        updatedAt: new Date(),
        owner: nodeData.meta?.owner || 'system',
        tags: nodeData.meta?.tags || [],
      },
      embeds: nodeData.embeds || [],
      backside: nodeData.backside || { prompts: [], negativePrompts: [], variables: {} },
      children: nodeData.children || [],
      parent: nodeData.parent || undefined,
    };

    // Prepare SQL query based on node type
    let sql = `
      INSERT INTO nodes (
        id, level, weight, content, embeds, meta, backside, 
        children, parent, status, kinds,
        task_start, task_due, task_effort, task_assignees, task_priority, task_status, task_deps,
        choices, selection, customText, routes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values: any[] = [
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
      // TaskNode fields (or null)
      'task' in newNode && newNode.task.start ? newNode.task.start.toISOString() : null,
      'task' in newNode && newNode.task.due ? newNode.task.due.toISOString() : null,
      'task' in newNode ? newNode.task.effort : null,
      'task' in newNode ? JSON.stringify(newNode.task.assignees) : null,
      'task' in newNode ? newNode.task.priority : null,
      'task' in newNode ? newNode.task.status : null,
      'task' in newNode ? JSON.stringify(newNode.task.deps) : null,
      // DecisionNode fields (or null)
      'choices' in newNode ? JSON.stringify(newNode.choices) : null,
      'choices' in newNode ? newNode.selection : null,
      'choices' in newNode ? newNode.customText : null,
      'choices' in newNode ? JSON.stringify(newNode.routes) : null,
    ];

    db.run(sql, values, function(err: Error | null) {
      if (err) {
        console.error('Error creating node:', err);
        return res.status(500).json({ message: 'Server error', error: err.message });
      }
      res.status(201).json(newNode);
    });
  } catch (error) {
    console.error('Error creating node:', error);
    res.status(500).json({ message: 'Server error', error: (error as Error).message });
  }
});

/**
 * @route   GET /nodes/:id
 * @desc    Retrieves a single NodeCard by ID.
 * @access  Public (for MVP)
 */
router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const stmt = db.prepare('SELECT * FROM nodes WHERE id = ?');
    stmt.get(id, (err: Error | null, row: NodeRow) => {
      if (err) {
        console.error('Error retrieving node:', err);
        return res.status(500).json({ message: 'Server error' });
      }

      if (!row) {
        return res.status(404).json({ message: 'Node not found' });
      }

      try {
        const parsedNode = parseNodeFromRow(row);
        res.json(parsedNode);
      } catch (parseError) {
        console.error('Error parsing node:', parseError);
        res.status(500).json({ message: 'Error parsing node data' });
      }
    });
  } catch (error) {
    console.error('Error retrieving node:', error);
    res.status(500).json({ message: 'Server error' });
  }
});
+
+/**
+ * @route   PATCH /nodes/:id
+ * @desc    Partially updates a NodeCard by ID (only updates provided fields).
+ * @access  Private (with future auth)
+ */
+router.patch('/:id', async (req: Request, res: Response) => {
+  const { id } = req.params;
+  const { nodeData } = req.body;
+
+  if (!nodeData) {
+    return res.status(400).json({ message: 'Node data is required.' });
+  }
+
+  try {
+    const existingStmt = db.prepare('SELECT * FROM nodes WHERE id = ?');
+    existingStmt.get(id, (err: Error | null, existingRow: NodeRow) => {
+      if (err) {
+        console.error('Error retrieving node for patch:', err);
+        return res.status(500).json({ message: 'Server error' });
+      }
+      if (!existingRow) {
+        return res.status(404).json({ message: 'Node not found' });
+      }
+
+      try {
+        const existingNode = parseNodeFromRow(existingRow);
+        const patchedNode = {
+          ...existingNode,
+          ...nodeData,
+          meta: {
+            ...existingNode.meta,
+            ...nodeData.meta,
+            updatedAt: new Date().toISOString(),
+          }
+        };
+
+        const updates: string[] = [];
+        const values: any[] = [];
+        Object.entries(patchedNode).forEach(([key, value]) => {
+          if (key !== 'id') {
+            updates.push(`${key} = ?`);
+            values.push(typeof value === 'object' ? JSON.stringify(value) : value);
+          }
+        });
+
+        const sql = `UPDATE nodes SET ${updates.join(', ')} WHERE id = ?`;
+        values.push(id);
+
+        db.run(sql, values, function (updateErr: Error | null) {
+          if (updateErr) {
+            console.error('Error patching node:', updateErr);
+            return res.status(500).json({ message: 'Server error', error: updateErr.message });
+          }
+          res.json(patchedNode);
+        });
+      } catch (parseError) {
+        console.error('Error parsing node for patch:', parseError);
+        res.status(500).json({ message: 'Error processing node patch' });
+      }
+    });
+  } catch (error) {
+    console.error('Error patching node:', error);
+    res.status(500).json({ message: 'Server error' });
+  }
+});
+
+export default router;

/**
 * @route   GET /nodes
 * @desc    Retrieves all nodes with optional filtering.
 * @access  Public (for MVP)
 */
router.get('/', (req: Request, res: Response) => {
  const { kind, status, limit, offset } = req.query;
  let sql = 'SELECT * FROM nodes';
  const params: any[] = [];

  const conditions: string[] = [];

  if (kind) {
    conditions.push('kinds LIKE ?');
    params.push(`%"${kind}"%`);
  }

  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  // Handle pagination
  const parsedLimit = Number(limit) || 100;
  const parsedOffset = Number(offset) || 0;
  sql += ' LIMIT ? OFFSET ?';
  params.push(parsedLimit, parsedOffset);

  try {
    const stmt = db.prepare(sql);
    stmt.all(params, (err: Error | null, rows: NodeRow[]) => {
      if (err) {
        console.error('Error retrieving nodes:', err);
        return res.status(500).json({ message: 'Server error' });
      }

      try {
        const nodes = rows.map(row => parseNodeFromRow(row));
        res.json({
          data: nodes,
          pagination: { limit: parsedLimit, offset: parsedOffset, count: nodes.length }
        });
      } catch (parseError) {
        console.error('Error parsing nodes:', parseError);
        res.status(500).json({ message: 'Error parsing nodes data' });
      }
    });
  } catch (error) {
    console.error('Error retrieving nodes:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   PUT /nodes/:id
 * @desc    Updates a NodeCard by ID.
 * @access  Public (for MVP)
 */
router.put('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const { nodeData } = req.body;

  if (!nodeData) {
    return res.status(400).json({ message: 'Node data is required.' });
  }

  db.get('SELECT * FROM nodes WHERE id = ?', [id], (err: Error | null, existingRow: NodeRow) => {
    if (err) {
      console.error('Error retrieving node for update:', err);
      return res.status(500).json({ message: 'Server error' });
    }
    if (!existingRow) {
      return res.status(404).json({ message: 'Node not found' });
    }

    try {
      const existingNode = parseNodeFromRow(existingRow);
      // Merge new data over existing data, deep merging meta, backside, etc.
      const updatedNode = {
        ...existingNode,
        ...nodeData,
        meta: {
          ...existingNode.meta,
          ...nodeData.meta,
          updatedAt: new Date().toISOString(), // Update timestamp
        },
        backside: {
          ...existingNode.backside,
          ...nodeData.backside,
        },
        // Handle task properties
        ...('task' in nodeData ? {
          task: {
            ...(isTaskNode(existingNode) ? existingNode.task : {}),
            ...nodeData.task,
          }
        } : {}),
        // Handle decision properties
        ...('choices' in nodeData ? {
          choices: {
            ...(isDecisionNode(existingNode) ? existingNode.choices : {}),
            ...nodeData.choices,
          }
        } : {}),
        ...('routes' in nodeData ? {
          routes: {
            ...(isDecisionNode(existingNode) ? existingNode.routes : {}),
            ...nodeData.routes,
          }
        } : {}),
/**
 * @route   PATCH /nodes/:id
 * @desc    Partially updates a NodeCard by ID (only updates provided fields).
 * @access  Public (for MVP)
 */
router.patch('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const { nodeData } = req.body;

  if (!nodeData) {
    return res.status(400).json({ message: 'Node data is required.' });
  }

  db.get('SELECT * FROM nodes WHERE id = ?', [id], (err: Error | null, existingRow: NodeRow) => {
    if (err) {
      console.error('Error retrieving node for patch:', err);
      return res.status(500).json({ message: 'Server error' });
    }
    if (!existingRow) {
      return res.status(404).json({ message: 'Node not found' });
    }

    try {
      const existingNode = parseNodeFromRow(existingRow);
      const patchedNode = {
        ...existingNode,
        ...nodeData,
        meta: {
          ...existingNode.meta,
          ...nodeData.meta,
          updatedAt: new Date().toISOString(),
        }
      };

      const sql = `
        UPDATE nodes SET
          level = ?, weight = ?, content = ?, embeds = ?, meta = ?, backside = ?,
          children = ?, parent = ?, status = ?, kinds = ?
        WHERE id = ?
      `;

      const values = [
        patchedNode.level,
        patchedNode.weight,
        patchedNode.content,
        JSON.stringify(patchedNode.embeds),
        JSON.stringify(patchedNode.meta),
        JSON.stringify(patchedNode.backside),
        JSON.stringify(patchedNode.children),
        patchedNode.parent || null,
        patchedNode.status,
        JSON.stringify(patchedNode.kinds),
        id
      ];

      db.run(sql, values, function (updateErr: Error | null) {
        if (updateErr) {
          console.error('Error patching node:', updateErr);
          return res.status(500).json({ message: 'Server error', error: updateErr.message });
        }
        res.json(patchedNode);
      });
    } catch (parseError) {
      console.error('Error parsing node for patch:', parseError);
      res.status(500).json({ message: 'Error processing node patch' });
    }
  });
});
      };

      const sql = `
        UPDATE nodes SET 
          level = ?, weight = ?, content = ?, embeds = ?, meta = ?, backside = ?, 
          children = ?, parent = ?, status = ?, kinds = ?,
          task_start = ?, task_due = ?, task_effort = ?, task_assignees = ?, 
          task_priority = ?, task_status = ?, task_deps = ?,
          choices = ?, selection = ?, customText = ?, routes = ?
        WHERE id = ?
      `;

      const values = [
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
        // TaskNode fields (or null)
        'task' in updatedNode && updatedNode.task.start ? updatedNode.task.start.toISOString() : null,
        'task' in updatedNode && updatedNode.task.due ? updatedNode.task.due.toISOString() : null,
        'task' in updatedNode ? updatedNode.task.effort : null,
        'task' in updatedNode ? JSON.stringify(updatedNode.task.assignees) : null,
        'task' in updatedNode ? updatedNode.task.priority : null,
        'task' in updatedNode ? updatedNode.task.status : null,
        'task' in updatedNode ? JSON.stringify(updatedNode.task.deps) : null,
        // DecisionNode fields (or null)
        'choices' in updatedNode ? JSON.stringify(updatedNode.choices) : null,
        'choices' in updatedNode ? updatedNode.selection : null,
        'choices' in updatedNode ? updatedNode.customText : null,
        'choices' in updatedNode ? JSON.stringify(updatedNode.routes) : null,
        id,
      ];

      db.run(sql, values, function(updateErr: Error | null) {
        if (updateErr) {
          console.error('Error updating node:', updateErr);
          return res.status(500).json({ message: 'Server error', error: updateErr.message });
        }
        res.json(updatedNode);
      });
    } catch (parseError) {
      console.error('Error parsing or updating node:', parseError);
      res.status(500).json({ message: 'Error processing node update' });
    }
  });
});

/**
 * @route   DELETE /nodes/:id
 * @desc    Deletes a NodeCard by ID.
 * @access  Public (for MVP)
 */
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params;

  db.run('DELETE FROM nodes WHERE id = ?', [id], function(err: Error | null) {
    if (err) {
      console.error('Error deleting node:', err);
      return res.status(500).json({ message: 'Server error', error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Node not found' });
    }
    res.json({ message: 'Node deleted successfully' });
  });
});


+
+/**
+ * @route   PATCH /nodes/:id
+ * @desc    Partially updates fields of a NodeCard by ID.
+ * @access  Public (for MVP)
+ */
+router.patch('/:id', (req: Request, res: Response) => {
+  const { id } = req.params;
+  const { nodeData } = req.body;
+
+  if (!nodeData) {
+    res.status(400).json({ message: 'Node data is required.' });
+    return;
+  }
+
+  db.get('SELECT * FROM nodes WHERE id = ?', [id], (err: Error | null, existingRow: NodeRow) => {
+    if (err) {
+      console.error('Error retrieving node for patch:', err);
+      res.status(500).json({ message: 'Server error' });
+      return;
+    }
+    if (!existingRow) {
+      res.status(404).json({ message: 'Node not found' });
+      return;
+    }
+
+    const existingNode = parseNodeFromRow(existingRow);
+    const patchedNode = {
+      ...existingNode,
+      ...nodeData,
+      meta: {
+        ...existingNode.meta,
+        ...nodeData.meta,
+        updatedAt: new Date().toISOString(),
+      }
+    };
+
+    const sql = `
+      UPDATE nodes SET
+        level = ?, weight = ?, content = ?, embeds = ?, meta = ?, backside = ?,
+        children = ?, parent = ?, status = ?, kinds = ?
+      WHERE id = ?
+    `;
+
+    const values = [
+      patchedNode.level,
+      patchedNode.weight,
+      patchedNode.content,
+      JSON.stringify(patchedNode.embeds),
+      JSON.stringify(patchedNode.meta),
+      JSON.stringify(patchedNode.backside),
+      JSON.stringify(patchedNode.children),
+      patchedNode.parent || null,
+      patchedNode.status,
+      JSON.stringify(patchedNode.kinds),
+      id
+    ];
+
+    db.run(sql, values, function(updateErr: Error | null) {
+      if (updateErr) {
+        console.error('Error patching node:', updateErr);
+        res.status(500).json({ message: 'Server error', error: updateErr.message });
+        return;
+      }
+      res.json(patchedNode);
  });
});
+
+export default router;
+});
+
+export default router;
+
+/**
+ * @route   PATCH /nodes/:id
+ * @desc    Partially updates a NodeCard by ID (only updates provided fields).
+ * @access  Public (for MVP)
+ */
+router.patch('/:id', (req: Request, res: Response) => {
+  const { id } = req.params;
+  const { nodeData } = req.body;
+
+  if (!nodeData) {
+    return res.status(400).json({ message: 'Node data is required.' });
+  }
+
+  try {
+    db.get('SELECT * FROM nodes WHERE id = ?', [id], (err: Error | null, existingRow: NodeRow) => {
+      if (err) {
+        console.error('Error retrieving node for patch:', err);
+        return res.status(500).json({ message: 'Server error' });
+      }
+      if (!existingRow) {
+        return res.status(404).json({ message: 'Node not found' });
+      }
+
+      const existingNode = parseNodeFromRow(existingRow);
+      const patchedNode: NodeCard | TaskNode | DecisionNode = {
+        ...existingNode,
+        ...nodeData,
+        meta: {
+          ...existingNode.meta,
+          ...nodeData.meta,
+          updatedAt: new Date().toISOString(),
+        }
+      };
+
+      const sql = `
+        UPDATE nodes SET
+          level = ?, weight = ?, content = ?, embeds = ?, meta = ?, backside = ?,
+          children = ?, parent = ?, status = ?, kinds = ?
+        WHERE id = ?
+      `;
+
+      const values = [
+        patchedNode.level,
+        patchedNode.weight,
+        patchedNode.content,
+        JSON.stringify(patchedNode.embeds),
+        JSON.stringify(patchedNode.meta),
+        JSON.stringify(patchedNode.backside),
+        JSON.stringify(patchedNode.children),
+        patchedNode.parent || null,
+        patchedNode.status,
+        JSON.stringify(patchedNode.kinds),
+        id
+      ];
+
+      db.run(sql, values, function(updateErr: Error | null) {
+        if (updateErr) {
+          console.error('Error patching node:', updateErr);
+          return res.status(500).json({ message: 'Server error', error: updateErr.message });
+        }
+        res.json(patchedNode);
+      });
+    });
+  } catch (error) {
+    console.error('Error patching node:', error);
+    res.status(500).json({ message: 'Server error' });
+  }
+});
+
+/**
+ * @route   PATCH /nodes/:id
+ * @desc    Partially updates a NodeCard by ID (only updates provided fields).
+ * @access  Public (for MVP)
+ */
+router.patch('/:id', (req: Request, res: Response): void => {
+  const { id } = req.params;
+  const { nodeData } = req.body;
+
+  if (!nodeData) {
+    res.status(400).json({ message: 'Node data is required.' });
+    return;
+  }
+
+  db.get('SELECT * FROM nodes WHERE id = ?', [id], (err: Error | null, existingRow: NodeRow) => {
+    if (err) {
+      console.error('Error retrieving node for patch:', err);
+      res.status(500).json({ message: 'Server error' });
+      return;
+    }
+    if (!existingRow) {
+      res.status(404).json({ message: 'Node not found' });
+      return;
+    }
+
+    try {
+      const existingNode = parseNodeFromRow(existingRow);
+      const patchedNode: any = {
+        ...existingNode,
+        ...nodeData,
+        meta: {
+          ...existingNode.meta,
+          ...nodeData.meta,
+          updatedAt: new Date().toISOString(),
+        }
+      };
+
+      const sql = `
+        UPDATE nodes SET
+          level = ?, weight = ?, content = ?, embeds = ?, meta = ?, backside = ?,
+          children = ?, parent = ?, status = ?, kinds = ?
+        WHERE id = ?
+      `;
+
+      const values = [
+        patchedNode.level,
+        patchedNode.weight,
+        patchedNode.content,
+        JSON.stringify(patchedNode.embeds),
+        JSON.stringify(patchedNode.meta),
+        JSON.stringify(patchedNode.backside),
+        JSON.stringify(patchedNode.children),
+        patchedNode.parent || null,
+        patchedNode.status,
+        JSON.stringify(patchedNode.kinds),
+        id
+      ];
+
+      db.run(sql, values, function(updateErr: Error | null) {
+        if (updateErr) {
+          console.error('Error patching node:', updateErr);
+          res.status(500).json({ message: 'Server error', error: updateErr.message });
+          return;
+        }
+        res.json(patchedNode);
+      });
+    } catch (parseError) {
+      console.error('Error parsing node for patch:', parseError);
+      res.status(500).json({ message: 'Error processing node patch' });
+    }
+  });
+});
+
+/**
+ * @route   PATCH /nodes/:id
+ * @desc    Partially updates a NodeCard by ID (only updates provided fields).
+ * @access  Public (for MVP)
+ */
+router.patch('/:id', (req: Request, res: Response) => {
+  const { id } = req.params;
+  const { nodeData } = req.body;
+
+  if (!nodeData) {
+    return res.status(400).json({ message: 'Node data is required.' });
+  }
+
+  db.get('SELECT * FROM nodes WHERE id = ?', [id], (err: Error | null, existingRow: NodeRow) => {
+    if (err) {
+      console.error('Error retrieving node for patch:', err);
+      return res.status(500).json({ message: 'Server error' });
+    }
+    if (!existingRow) {
+      return res.status(404).json({ message: 'Node not found' });
+    }
+
+    try {
+      const existingNode = parseNodeFromRow(existingRow);
+      const patchedNode = {
+        ...existingNode,
+        ...nodeData,
+        meta: {
+          ...existingNode.meta,
+          ...nodeData.meta,
+          updatedAt: new Date().toISOString(),
+        }
+      };
+
+      const sql = `
+        UPDATE nodes SET
+          level = ?, weight = ?, content = ?, embeds = ?, meta = ?, backside = ?,
+          children = ?, parent = ?, status = ?, kinds = ?
+        WHERE id = ?
+      `;
+
+      const values = [
+        patchedNode.level,
+        patchedNode.weight,
+        patchedNode.content,
+        JSON.stringify(patchedNode.embeds),
+        JSON.stringify(patchedNode.meta),
+        JSON.stringify(patchedNode.backside),
+        JSON.stringify(patchedNode.children),
+        patchedNode.parent || null,
+        patchedNode.status,
+        JSON.stringify(patchedNode.kinds),
+        id
+      ];
+
+      db.run(sql, values, function(updateErr: Error | null) {
+        if (updateErr) {
+          console.error('Error patching node:', updateErr);
+          return res.status(500).json({ message: 'Server error', error: updateErr.message });
+        }
+        res.json(patchedNode);
+      });
+    } catch (parseError) {
+      console.error('Error parsing node for patch:', parseError);
+      res.status(500).json({ message: 'Error processing node patch' });
+    }
+  });
});