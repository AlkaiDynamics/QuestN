import { ContextString, ContextRow } from '../types/questn';
import db from '../db/sqlite';
import { NotFoundError, ValidationError } from '../errors/customErrors';

const contextId = 'active-context-for-mvp'; // Simple static ID for local-first MVP

export class ContextService {
  /**
   * Retrieves the active ContextString
   */
  static async getContext(): Promise<ContextString> {
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('SELECT * FROM contexts WHERE id = ?');
      stmt.get(contextId, (err: Error | null, row: ContextRow) => {
        if (err) {
          reject(new Error(`Error retrieving context: ${err.message}`));
        } else if (!row) {
          reject(new NotFoundError('Context not found'));
        } else {
          try {
            const parsedContext: ContextString = {
              id: row.id,
              root: row.root,
              chain: JSON.parse(row.chain),
              weights: JSON.parse(row.weights),
              flags: JSON.parse(row.flags),
            };
            resolve(parsedContext);
          } catch (parseError) {
            reject(new Error(`Error parsing context data: ${(parseError as Error).message}`));
          }
        }
      });
    });
  }

  /**
   * Sets the root node of the active ContextString
   */
  static async setRoot(nodeId: string): Promise<void> {
    if (!nodeId) {
      throw new ValidationError('Node ID is required');
    }

    return new Promise((resolve, reject) => {
      const stmt = db.prepare('UPDATE contexts SET root = ?, chain = ?, weights = ? WHERE id = ?');
      stmt.run(
        nodeId, 
        JSON.stringify([nodeId]), 
        JSON.stringify({ [nodeId]: 1 }), 
        contextId,
        function(err: Error | null) {
          if (err) {
            reject(new Error(`Error setting context root: ${err.message}`));
          } else {
            resolve();
          }
        }
      );
    });
  }

  /**
   * Updates the chain in the active ContextString
   */
  static async updateChain(chain: string[], weights: Record<string, number>): Promise<void> {
    if (!chain || !weights) {
      throw new ValidationError('Chain and weights are required');
    }

    return new Promise((resolve, reject) => {
      const stmt = db.prepare('UPDATE contexts SET chain = ?, weights = ? WHERE id = ?');
      stmt.run(
        JSON.stringify(chain), 
        JSON.stringify(weights), 
        contextId,
        function(err: Error | null) {
          if (err) {
            reject(new Error(`Error updating context chain: ${err.message}`));
          } else {
            resolve();
          }
        }
      );
    });
  }

  /**
   * Updates the flags in the active ContextString
   */
  static async updateFlags(flags: Record<string, boolean>): Promise<void> {
    if (!flags) {
      throw new ValidationError('Flags are required');
    }

    return new Promise((resolve, reject) => {
      const stmt = db.prepare('UPDATE contexts SET flags = ? WHERE id = ?');
      stmt.run(
        JSON.stringify(flags), 
        contextId,
        function(err: Error | null) {
          if (err) {
            reject(new Error(`Error updating context flags: ${err.message}`));
          } else {
            resolve();
          }
        }
      );
    });
  }

  /**
   * Resets the active ContextString to default values
   */
  static async resetContext(): Promise<void> {
    return new Promise((resolve, reject) => {
      const stmt = db.prepare('UPDATE contexts SET root = ?, chain = ?, weights = ?, flags = ? WHERE id = ?');
      stmt.run(
        '', 
        JSON.stringify([]), 
        JSON.stringify({}), 
        JSON.stringify({}),
        contextId,
        function(err: Error | null) {
          if (err) {
            reject(new Error(`Error resetting context: ${err.message}`));
          } else {
            resolve();
          }
        }
      );
    });
  }
}