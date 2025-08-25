import { Edge, EdgeRow } from '../types/questn';
import { getDb } from '../db/sqlite';
import { generateEdgeId } from '../utils/idGenerator';
import { NotFoundError, ValidationError } from '../errors/customErrors';

export class EdgeService {
  /**
   * Creates a new Edge
   */
  static async createEdge(edgeData: Partial<Edge>, userId?: string): Promise<Edge> {
    const { from, to, kind, strength, label } = edgeData;
    
    if (!from || !to || !kind || strength === undefined) {
      throw new ValidationError('From, To, Kind, and Strength are required');
    }
    if (!userId) {
      throw new ValidationError('User ID is required for edge creation');
    }

    const newEdge: Edge = {
      id: generateEdgeId(),
      from,
      to,
      kind,
      strength,
      label,
      owner: userId,
    };

    const db = await getDb();
    try {
      await db.run(
        'INSERT INTO edges (id, "from", "to", kind, strength, label, owner) VALUES (?, ?, ?, ?, ?, ?, ?)',
        newEdge.id,
        newEdge.from,
        newEdge.to,
        newEdge.kind,
        newEdge.strength,
        newEdge.label || null,
        newEdge.owner
      );
      return newEdge;
    } catch (err) {
      throw new Error(`Error creating edge: ${(err as Error).message}`);
    }
  }

  /**
   * Retrieves all edges with optional filtering
   */
  static async getEdges(filters?: { from?: string; to?: string; kind?: string }): Promise<Edge[]> {
    const db = await getDb();
    let sql = 'SELECT * FROM edges';
    const params: any[] = [];

    if (filters?.from || filters?.to || filters?.kind) {
      sql += ' WHERE ';
      const conditions: string[] = [];

      if (filters.from) {
        conditions.push('"from" = ?');
        params.push(filters.from);
      }

      if (filters.to) {
        conditions.push('"to" = ?');
        params.push(filters.to);
      }

      if (filters.kind) {
        conditions.push('kind = ?');
        params.push(filters.kind);
      }

      sql += conditions.join(' AND ');
    }

    try {
      const rows = await db.all(sql, ...params);
      const edges: Edge[] = rows.map(row => ({
        id: row.id,
        from: row.from,
        to: row.to,
        kind: row.kind as any,
        strength: row.strength,
        label: row.label || undefined,
        owner: row.owner || undefined,
      }));
      return edges;
    } catch (err) {
      throw new Error(`Error retrieving edges: ${(err as Error).message}`);
    }
  }

  /**
   * Retrieves a single Edge by ID
   */
  static async getEdgeById(id: string): Promise<Edge> {
    const db = await getDb();
    try {
      const row = await db.get('SELECT * FROM edges WHERE id = ?', id);
      if (!row) {
        throw new NotFoundError('Edge not found');
      }
      const edge: Edge = {
        id: row.id,
        from: row.from,
        to: row.to,
        kind: row.kind as any,
        strength: row.strength,
        label: row.label || undefined,
        owner: row.owner || undefined,
      };
      return edge;
    } catch (err) {
      if (err instanceof NotFoundError) {
        throw err;
      }
      throw new Error(`Error retrieving edge: ${(err as Error).message}`);
    }
  }

  /**
   * Retrieves all edges originating from a specific node
   */
  static async getEdgesFromNode(nodeId: string): Promise<Edge[]> {
    const db = await getDb();
    try {
      const rows = await db.all('SELECT * FROM edges WHERE "from" = ?', nodeId);
      const edges: Edge[] = rows.map(row => ({
        id: row.id,
        from: row.from,
        to: row.to,
        kind: row.kind as any,
        strength: row.strength,
        label: row.label || undefined,
        owner: row.owner || undefined,
      }));
      return edges;
    } catch (err) {
      throw new Error(`Error retrieving edges from node: ${(err as Error).message}`);
    }
  }

  /**
   * Retrieves all edges pointing to a specific node
   */
  static async getEdgesToNode(nodeId: string): Promise<Edge[]> {
    const db = await getDb();
    try {
      const rows = await db.all('SELECT * FROM edges WHERE "to" = ?', nodeId);
      const edges: Edge[] = rows.map(row => ({
        id: row.id,
        from: row.from,
        to: row.to,
        kind: row.kind as any,
        strength: row.strength,
        label: row.label || undefined,
        owner: row.owner || undefined,
      }));
      return edges;
    } catch (err) {
      throw new Error(`Error retrieving edges to node: ${(err as Error).message}`);
    }
  }

  /**
   * Deletes an Edge by ID
   */
  static async deleteEdge(id: string, userId?: string): Promise<void> {
    const db = await getDb();
    const edge = await this.getEdgeById(id);
    if (userId && edge.owner !== userId) {
      throw new ValidationError('Unauthorized: You do not own this edge');
    }
    try {
      const result = await db.run('DELETE FROM edges WHERE id = ?', id);
      if (result.changes === 0) {
        throw new NotFoundError('Edge not found');
      }
    } catch (err) {
      if (err instanceof NotFoundError || err instanceof ValidationError) {
        throw err;
      }
      throw new Error(`Error deleting edge: ${(err as Error).message}`);
    }
  }
}