import { Edge, EdgeRow } from '../types/questn';
import db from '../db/sqlite';
import { generateEdgeId } from '../utils/idGenerator';
import { NotFoundError, ValidationError } from '../errors/customErrors';

export class EdgeService {
  /**
   * Creates a new Edge
   */
  static async createEdge(edgeData: Partial<Edge>): Promise<Edge> {
    const { from, to, kind, strength, label } = edgeData;
    
    if (!from || !to || !kind || strength === undefined) {
      throw new ValidationError('From, To, Kind, and Strength are required');
    }

    const newEdge: Edge = {
      id: generateEdgeId(),
      from,
      to,
      kind,
      strength,
      label,
    };

    return new Promise((resolve, reject) => {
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
            reject(new Error(`Error creating edge: ${err.message}`));
          } else {
            resolve(newEdge);
          }
        }
      );
    });
  }

  /**
   * Retrieves all edges with optional filtering
   */
  static async getEdges(filters?: { from?: string; to?: string; kind?: string }): Promise<Edge[]> {
    return new Promise((resolve, reject) => {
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

      const stmt = db.prepare(sql);
      stmt.all(params, (err: Error | null, rows: EdgeRow[]) => {
        if (err) {
          reject(new Error(`Error retrieving edges: ${err.message}`));
        } else {
          const edges: Edge[] = rows.map(row => ({
            id: row.id,
            from: row.from,
            to: row.to,
            kind: row.kind as any,
            strength: row.strength,
            label: row.label || undefined,
          }));
          resolve(edges);
        }
      });
    });
  }

  /**
   * Retrieves a single Edge by ID
   */
  static async getEdgeById(id: string): Promise<Edge> {
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('SELECT * FROM edges WHERE id = ?');
      stmt.get(id, (err: Error | null, row: EdgeRow) => {
        if (err) {
          reject(new Error(`Error retrieving edge: ${err.message}`));
        } else if (!row) {
          reject(new NotFoundError('Edge not found'));
        } else {
          const edge: Edge = {
            id: row.id,
            from: row.from,
            to: row.to,
            kind: row.kind as any,
            strength: row.strength,
            label: row.label || undefined,
          };
          resolve(edge);
        }
      });
    });
  }

  /**
   * Retrieves all edges originating from a specific node
   */
  static async getEdgesFromNode(nodeId: string): Promise<Edge[]> {
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('SELECT * FROM edges WHERE "from" = ?');
      stmt.all([nodeId], (err: Error | null, rows: EdgeRow[]) => {
        if (err) {
          reject(new Error(`Error retrieving edges from node: ${err.message}`));
        } else {
          const edges: Edge[] = rows.map(row => ({
            id: row.id,
            from: row.from,
            to: row.to,
            kind: row.kind as any,
            strength: row.strength,
            label: row.label || undefined,
          }));
          resolve(edges);
        }
      });
    });
  }

  /**
   * Retrieves all edges pointing to a specific node
   */
  static async getEdgesToNode(nodeId: string): Promise<Edge[]> {
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('SELECT * FROM edges WHERE "to" = ?');
      stmt.all([nodeId], (err: Error | null, rows: EdgeRow[]) => {
        if (err) {
          reject(new Error(`Error retrieving edges to node: ${err.message}`));
        } else {
          const edges: Edge[] = rows.map(row => ({
            id: row.id,
            from: row.from,
            to: row.to,
            kind: row.kind as any,
            strength: row.strength,
            label: row.label || undefined,
          }));
          resolve(edges);
        }
      });
    });
  }

  /**
   * Deletes an Edge by ID
   */
  static async deleteEdge(id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('DELETE FROM edges WHERE id = ?');
      stmt.run(id, function(err: Error | null) {
        if (err) {
          reject(new Error(`Error deleting edge: ${err.message}`));
        } else if (this.changes === 0) {
          reject(new NotFoundError('Edge not found'));
        } else {
          resolve();
        }
      });
    });
  }
}