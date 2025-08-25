"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sqlite_1 = __importDefault(require("../db/sqlite"));
const router = (0, express_1.Router)();
// --- Helper function for ID generation ---
const generateEdgeId = () => `EDGE::${Date.now()}`;
/**
 * @route   POST /edges
 * @desc    Creates a new Edge.
 * @access  Public (for MVP)
 */
router.post('/', async (req, res) => {
    const { from, to, kind, strength, label } = req.body;
    if (!from || !to || !kind || strength === undefined) {
        return res.status(400).json({ message: 'From, To, Kind, and Strength are required.' });
    }
    const newEdge = {
        id: generateEdgeId(),
        from,
        to,
        kind,
        strength,
        label,
    };
    try {
        const stmt = sqlite_1.default.prepare('INSERT INTO edges VALUES (?, ?, ?, ?, ?, ?)');
        stmt.run(newEdge.id, newEdge.from, newEdge.to, newEdge.kind, newEdge.strength, newEdge.label || null, function (err) {
            if (err) {
                console.error('Error creating edge:', err);
                return res.status(500).json({ message: 'Server error', error: err.message });
            }
            res.status(201).json(newEdge);
        });
    }
    catch (error) {
        console.error('Error creating edge:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});
/**
 * @route   GET /edges
 * @desc    Retrieves all edges with optional filtering.
 * @access  Public (for MVP)
 */
router.get('/', (req, res) => {
    const { from, to, kind } = req.query;
    let sql = 'SELECT * FROM edges';
    const params = [];
    if (from || to || kind) {
        sql += ' WHERE ';
        const conditions = [];
        if (from) {
            conditions.push('"from" = ?');
            params.push(from);
        }
        if (to) {
            conditions.push('"to" = ?');
            params.push(to);
        }
        if (kind) {
            conditions.push('kind = ?');
            params.push(kind);
        }
        sql += conditions.join(' AND ');
    }
    try {
        const stmt = sqlite_1.default.prepare(sql);
        stmt.all(params, (err, rows) => {
            if (err) {
                console.error('Error retrieving edges:', err);
                return res.status(500).json({ message: 'Server error' });
            }
            const edges = rows.map(row => ({
                id: row.id,
                from: row.from,
                to: row.to,
                kind: row.kind,
                strength: row.strength,
                label: row.label || undefined,
            }));
            res.json(edges);
        });
    }
    catch (error) {
        console.error('Error retrieving edges:', error);
        res.status(500).json({ message: 'Server error' });
    }
});
/**
 * @route   GET /edges/:id
 * @desc    Retrieves a single Edge by ID.
 * @access  Public (for MVP)
 */
router.get('/:id', (req, res) => {
    const { id } = req.params;
    try {
        const stmt = sqlite_1.default.prepare('SELECT * FROM edges WHERE id = ?');
        stmt.get(id, (err, row) => {
            if (err) {
                console.error('Error retrieving edge:', err);
                return res.status(500).json({ message: 'Server error' });
            }
            if (!row) {
                return res.status(404).json({ message: 'Edge not found' });
            }
            const edge = {
                id: row.id,
                from: row.from,
                to: row.to,
                kind: row.kind,
                strength: row.strength,
                label: row.label || undefined,
            };
            res.json(edge);
        });
    }
    catch (error) {
        console.error('Error retrieving edge:', error);
        res.status(500).json({ message: 'Server error' });
    }
});
/**
 * @route   DELETE /edges/:id
 * @desc    Deletes an Edge by ID.
 * @access  Public (for MVP)
 */
router.delete('/:id', (req, res) => {
    const { id } = req.params;
    try {
        const stmt = sqlite_1.default.prepare('DELETE FROM edges WHERE id = ?');
        stmt.run(id, function (err) {
            if (err) {
                console.error('Error deleting edge:', err);
                return res.status(500).json({ message: 'Server error' });
            }
            if (this.changes === 0) {
                return res.status(404).json({ message: 'Edge not found' });
            }
            res.json({ message: 'Edge deleted successfully' });
        });
    }
    catch (error) {
        console.error('Error deleting edge:', error);
        res.status(500).json({ message: 'Server error' });
    }
});
/**
 * @route   GET /edges/from/:nodeId
 * @desc    Retrieves all edges originating from a specific node.
 * @access  Public (for MVP)
 */
router.get('/from/:nodeId', (req, res) => {
    const { nodeId } = req.params;
    try {
        const stmt = sqlite_1.default.prepare('SELECT * FROM edges WHERE "from" = ?');
        stmt.all([nodeId], (err, rows) => {
            if (err) {
                console.error('Error retrieving edges from node:', err);
                return res.status(500).json({ message: 'Server error' });
            }
            const edges = rows.map(row => ({
                id: row.id,
                from: row.from,
                to: row.to,
                kind: row.kind,
                strength: row.strength,
                label: row.label || undefined,
            }));
            res.json(edges);
        });
    }
    catch (error) {
        console.error('Error retrieving edges from node:', error);
        res.status(500).json({ message: 'Server error' });
    }
});
/**
 * @route   GET /edges/to/:nodeId
 * @desc    Retrieves all edges pointing to a specific node.
 * @access  Public (for MVP)
 */
router.get('/to/:nodeId', (req, res) => {
    const { nodeId } = req.params;
    try {
        const stmt = sqlite_1.default.prepare('SELECT * FROM edges WHERE "to" = ?');
        stmt.all([nodeId], (err, rows) => {
            if (err) {
                console.error('Error retrieving edges to node:', err);
                return res.status(500).json({ message: 'Server error' });
            }
            const edges = rows.map(row => ({
                id: row.id,
                from: row.from,
                to: row.to,
                kind: row.kind,
                strength: row.strength,
                label: row.label || undefined,
            }));
            res.json(edges);
        });
    }
    catch (error) {
        console.error('Error retrieving edges to node:', error);
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;
//# sourceMappingURL=edges.js.map