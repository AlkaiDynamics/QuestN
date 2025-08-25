"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sqlite_1 = __importDefault(require("../db/sqlite"));
const router = (0, express_1.Router)();
const contextId = 'active-context-for-mvp'; // Simple static ID for local-first MVP
/**
 * @route   GET /context
 * @desc    Retrieves the active ContextString.
 * @access  Public (for MVP)
 */
router.get('/', (req, res) => {
    try {
        const stmt = sqlite_1.default.prepare('SELECT * FROM contexts WHERE id = ?');
        stmt.get(contextId, (err, row) => {
            if (err) {
                console.error('Error retrieving context:', err);
                return res.status(500).json({ message: 'Server error' });
            }
            if (!row) {
                return res.status(404).json({ message: 'Context not found.' });
            }
            try {
                const parsedContext = {
                    id: row.id,
                    root: row.root,
                    chain: JSON.parse(row.chain),
                    weights: JSON.parse(row.weights),
                    flags: JSON.parse(row.flags),
                };
                res.json(parsedContext);
            }
            catch (parseError) {
                console.error('Error parsing context:', parseError);
                res.status(500).json({ message: 'Error parsing context data' });
            }
        });
    }
    catch (error) {
        console.error('Error retrieving context:', error);
        res.status(500).json({ message: 'Server error' });
    }
});
/**
 * @route   POST /context/set-root
 * @desc    Sets the root node of the active ContextString.
 * @access  Public (for MVP)
 */
router.post('/set-root', async (req, res) => {
    const { nodeId } = req.body;
    if (!nodeId) {
        return res.status(400).json({ message: 'Node ID is required.' });
    }
    try {
        const stmt = sqlite_1.default.prepare('UPDATE contexts SET root = ?, chain = ?, weights = ? WHERE id = ?');
        stmt.run(nodeId, JSON.stringify([nodeId]), JSON.stringify({ [nodeId]: 1 }), contextId, function (err) {
            if (err) {
                console.error('Error setting context root:', err);
                return res.status(500).json({ message: 'Server error', error: err.message });
            }
            res.status(200).json({ message: 'Context root updated successfully.' });
        });
    }
    catch (error) {
        console.error('Error setting context root:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});
/**
 * @route   POST /context/update-chain
 * @desc    Updates the chain in the active ContextString.
 * @access  Public (for MVP)
 */
router.post('/update-chain', async (req, res) => {
    const { chain, weights } = req.body;
    if (!chain || !weights) {
        return res.status(400).json({ message: 'Chain and weights are required.' });
    }
    try {
        const stmt = sqlite_1.default.prepare('UPDATE contexts SET chain = ?, weights = ? WHERE id = ?');
        stmt.run(JSON.stringify(chain), JSON.stringify(weights), contextId, function (err) {
            if (err) {
                console.error('Error updating context chain:', err);
                return res.status(500).json({ message: 'Server error', error: err.message });
            }
            res.status(200).json({ message: 'Context chain updated successfully.' });
        });
    }
    catch (error) {
        console.error('Error updating context chain:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});
/**
 * @route   POST /context/update-flags
 * @desc    Updates the flags in the active ContextString.
 * @access  Public (for MVP)
 */
router.post('/update-flags', async (req, res) => {
    const { flags } = req.body;
    if (!flags) {
        return res.status(400).json({ message: 'Flags are required.' });
    }
    try {
        const stmt = sqlite_1.default.prepare('UPDATE contexts SET flags = ? WHERE id = ?');
        stmt.run(JSON.stringify(flags), contextId, function (err) {
            if (err) {
                console.error('Error updating context flags:', err);
                return res.status(500).json({ message: 'Server error', error: err.message });
            }
            res.status(200).json({ message: 'Context flags updated successfully.' });
        });
    }
    catch (error) {
        console.error('Error updating context flags:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});
/**
 * @route   POST /context/reset
 * @desc    Resets the active ContextString to default values.
 * @access  Public (for MVP)
 */
router.post('/reset', async (req, res) => {
    try {
        const stmt = sqlite_1.default.prepare('UPDATE contexts SET root = ?, chain = ?, weights = ?, flags = ? WHERE id = ?');
        stmt.run('', JSON.stringify([]), JSON.stringify({}), JSON.stringify({}), contextId, function (err) {
            if (err) {
                console.error('Error resetting context:', err);
                return res.status(500).json({ message: 'Server error', error: err.message });
            }
            res.status(200).json({ message: 'Context reset successfully.' });
        });
    }
    catch (error) {
        console.error('Error resetting context:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});
exports.default = router;
//# sourceMappingURL=context.js.map