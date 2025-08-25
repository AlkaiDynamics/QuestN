"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sqlite_1 = __importDefault(require("../db/sqlite"));
const router = (0, express_1.Router)();
// --- Helper function for ID generation (for MVP) ---
const generateNodeId = (type) => {
    return `ECS::questn::${type}::${Date.now()}`;
};
// Helper function to parse node from database row
const parseNodeFromRow = (row) => {
    const baseNode = {
        id: row.id,
        level: row.level,
        weight: row.weight,
        content: row.content,
        embeds: JSON.parse(row.embeds),
        meta: JSON.parse(row.meta),
        backside: JSON.parse(row.backside),
        children: JSON.parse(row.children),
        parent: row.parent || undefined,
        status: row.status,
        kinds: JSON.parse(row.kinds),
    };
    // Check if it's a TaskNode by looking for a task-specific field
    if (row.task_priority) {
        const taskNode = {
            ...baseNode,
            task: {
                start: row.task_start ? new Date(row.task_start) : undefined,
                due: row.task_due ? new Date(row.task_due) : undefined,
                effort: row.task_effort,
                assignees: JSON.parse(row.task_assignees || '[]'),
                priority: row.task_priority,
                status: row.task_status,
                deps: JSON.parse(row.task_deps || '[]'),
            },
        };
        return taskNode;
    }
    // Check if it's a DecisionNode by looking for a choices field
    if (row.choices) {
        const decisionNode = {
            ...baseNode,
            choices: JSON.parse(row.choices),
            selection: row.selection,
            customText: row.customText || undefined,
            routes: JSON.parse(row.routes || '{}'),
        };
        return decisionNode;
    }
    return baseNode;
};
// Type guard functions
const isTaskNode = (node) => {
    return 'task' in node;
};
const isDecisionNode = (node) => {
    return 'choices' in node;
};
/**
 * @route   POST /nodes
 * @desc    Creates a new NodeCard, TaskNode, or DecisionNode.
 * @access  Public (for MVP)
 */
router.post('/', async (req, res) => {
    const { nodeData } = req.body;
    if (!nodeData || !nodeData.kinds) {
        return res.status(400).json({ message: 'Node data and kinds are required.' });
    }
    try {
        const newNode = {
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
        const values = [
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
        sqlite_1.default.run(sql, values, function (err) {
            if (err) {
                console.error('Error creating node:', err);
                return res.status(500).json({ message: 'Server error', error: err.message });
            }
            res.status(201).json(newNode);
        });
    }
    catch (error) {
        console.error('Error creating node:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});
/**
 * @route   GET /nodes/:id
 * @desc    Retrieves a single NodeCard by ID.
 * @access  Public (for MVP)
 */
router.get('/:id', (req, res) => {
    const { id } = req.params;
    try {
        const stmt = sqlite_1.default.prepare('SELECT * FROM nodes WHERE id = ?');
        stmt.get(id, (err, row) => {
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
            }
            catch (parseError) {
                console.error('Error parsing node:', parseError);
                res.status(500).json({ message: 'Error parsing node data' });
            }
        });
    }
    catch (error) {
        console.error('Error retrieving node:', error);
        res.status(500).json({ message: 'Server error' });
    }
});
/**
 * @route   GET /nodes
 * @desc    Retrieves all nodes with optional filtering.
 * @access  Public (for MVP)
 */
router.get('/', (req, res) => {
    const { kind, status } = req.query;
    let sql = 'SELECT * FROM nodes';
    const params = [];
    if (kind || status) {
        sql += ' WHERE ';
        const conditions = [];
        if (kind) {
            conditions.push('kinds LIKE ?');
            params.push(`%"${kind}"%`);
        }
        if (status) {
            conditions.push('status = ?');
            params.push(status);
        }
        sql += conditions.join(' AND ');
    }
    try {
        const stmt = sqlite_1.default.prepare(sql);
        stmt.all(params, (err, rows) => {
            if (err) {
                console.error('Error retrieving nodes:', err);
                return res.status(500).json({ message: 'Server error' });
            }
            try {
                const nodes = rows.map(row => parseNodeFromRow(row));
                res.json(nodes);
            }
            catch (parseError) {
                console.error('Error parsing nodes:', parseError);
                res.status(500).json({ message: 'Error parsing nodes data' });
            }
        });
    }
    catch (error) {
        console.error('Error retrieving nodes:', error);
        res.status(500).json({ message: 'Server error' });
    }
});
/**
 * @route   PUT /nodes/:id
 * @desc    Updates a NodeCard by ID.
 * @access  Public (for MVP)
 */
router.put('/:id', (req, res) => {
    const { id } = req.params;
    const { nodeData } = req.body;
    if (!nodeData) {
        return res.status(400).json({ message: 'Node data is required.' });
    }
    sqlite_1.default.get('SELECT * FROM nodes WHERE id = ?', [id], (err, existingRow) => {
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
            sqlite_1.default.run(sql, values, function (updateErr) {
                if (updateErr) {
                    console.error('Error updating node:', updateErr);
                    return res.status(500).json({ message: 'Server error', error: updateErr.message });
                }
                res.json(updatedNode);
            });
        }
        catch (parseError) {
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
router.delete('/:id', (req, res) => {
    const { id } = req.params;
    sqlite_1.default.run('DELETE FROM nodes WHERE id = ?', [id], function (err) {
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
exports.default = router;
//# sourceMappingURL=nodes.js.map