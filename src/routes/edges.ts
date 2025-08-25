import { Router, Request, Response } from 'express';
import { Edge, EdgeRow } from '../types/questn';
import db from '../db/sqlite';

const router = Router();

// --- Helper function for ID generation ---
const generateEdgeId = (): string => `EDGE::${Date.now()}`;

/**
 * @route   POST /edges
 * @desc    Creates a new Edge.
 * @access  Public (for MVP)
 */
router.post('/', async (req: Request, res: Response) => {
  const { from, to, kind, strength, label } = req.body;
  if (!from || !to || !kind || strength === undefined) {
    return res.status(400).json({ message: 'From, To, Kind, and Strength are required.' });
  }

  const newEdge: Edge = {
    id: generateEdgeId(),
    from,
    to,
    kind,
    strength,
    label,
  };

  try {
    const stmt = db.prepare('INSERT INTO edges VALUES (?, ?, ?, ?, ?, ?)');
    stmt.run(
      newEdge.id, 
      newEdge.from, 
      newEdge.to, 
      newEdge.kind, 
      newEdge.strength, 
      newEdge.label || null,
      function(err: Error | null) {
        if (err) {
          console.error('Error creating edge:', err);
          return res.status(500).json({ message: 'Server error', error: err.message });
        }
        res.status(201).json(newEdge);
      }
    );
  } catch (error) {
    console.error('Error creating edge:', error);
    res.status(500).json({ message: 'Server error', error: (error as Error).message });
  }
});

/**
 * @route   GET /edges
 * @desc    Retrieves all edges with optional filtering.
 * @access  Public (for MVP)
 */
router.get('/', (req: Request, res: Response) => {
  const { from, to, kind } = req.query;
  let sql = 'SELECT * FROM edges';
  const params: any[] = [];

  if (from || to || kind) {
    sql += ' WHERE ';
    const conditions: string[] = [];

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
    const stmt = db.prepare(sql);
    stmt.all(params, (err: Error | null, rows: EdgeRow[]) => {
      if (err) {
        console.error('Error retrieving edges:', err);
        return res.status(500).json({ message: 'Server error' });
      }

      const edges: Edge[] = rows.map(row => ({
        id: row.id,
        from: row.from,
        to: row.to,
        kind: row.kind as any,
        strength: row.strength,
        label: row.label || undefined,
      }));

      res.json(edges);
    });
  } catch (error) {
    console.error('Error retrieving edges:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   GET /edges/:id
 * @desc    Retrieves a single Edge by ID.
 * @access  Public (for MVP)
 */
router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const stmt = db.prepare('SELECT * FROM edges WHERE id = ?');
    stmt.get(id, (err: Error | null, row: EdgeRow) => {
      if (err) {
        console.error('Error retrieving edge:', err);
        return res.status(500).json({ message: 'Server error' });
      }

      if (!row) {
        return res.status(404).json({ message: 'Edge not found' });
      }

      const edge: Edge = {
        id: row.id,
        from: row.from,
        to: row.to,
        kind: row.kind as any,
        strength: row.strength,
        label: row.label || undefined,
      };

      res.json(edge);
    });
  } catch (error) {
    console.error('Error retrieving edge:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   DELETE /edges/:id
 * @desc    Deletes an Edge by ID.
 * @access  Public (for MVP)
 */
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const stmt = db.prepare('DELETE FROM edges WHERE id = ?');
    stmt.run(id, function(err: Error | null) {
      if (err) {
        console.error('Error deleting edge:', err);
        return res.status(500).json({ message: 'Server error' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ message: 'Edge not found' });
      }

      res.json({ message: 'Edge deleted successfully' });
    });
  } catch (error) {
    console.error('Error deleting edge:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   GET /edges/from/:nodeId
 * @desc    Retrieves all edges originating from a specific node.
 * @access  Public (for MVP)
 */
router.get('/from/:nodeId', (req: Request, res: Response) => {
  const { nodeId } = req.params;
  try {
    const stmt = db.prepare('SELECT * FROM edges WHERE "from" = ?');
    stmt.all([nodeId], (err: Error | null, rows: EdgeRow[]) => {
      if (err) {
        console.error('Error retrieving edges from node:', err);
        return res.status(500).json({ message: 'Server error' });
      }

      const edges: Edge[] = rows.map(row => ({
        id: row.id,
        from: row.from,
        to: row.to,
        kind: row.kind as any,
        strength: row.strength,
        label: row.label || undefined,
      }));

      res.json(edges);
    });
  } catch (error) {
    console.error('Error retrieving edges from node:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   GET /edges/to/:nodeId
 * @desc    Retrieves all edges pointing to a specific node.
 * @access  Public (for MVP)
 */
router.get('/to/:nodeId', (req: Request, res: Response) => {
  const { nodeId } = req.params;
  try {
    const stmt = db.prepare('SELECT * FROM edges WHERE "to" = ?');
    stmt.all([nodeId], (err: Error | null, rows: EdgeRow[]) => {
      if (err) {
        console.error('Error retrieving edges to node:', err);
        return res.status(500).json({ message: 'Server error' });
      }

      const edges: Edge[] = rows.map(row => ({
        id: row.id,
        from: row.from,
        to: row.to,
        kind: row.kind as any,
        strength: row.strength,
        label: row.label || undefined,
      }));

      res.json(edges);
    });
  } catch (error) {
    console.error('Error retrieving edges to node:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;