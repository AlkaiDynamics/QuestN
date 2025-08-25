import db from './sqlite';

/**
 * Initializes the SQLite database with a normalized schema.
 * This creates separate tables for core_nodes, task_nodes, and decision_nodes.
 */
const normalizedSetupDb = () => {
  db.serialize(() => {
    // Create the core_nodes table with common fields
    db.run(`
      CREATE TABLE IF NOT EXISTS core_nodes (
        id TEXT PRIMARY KEY,
        level TEXT NOT NULL,
        weight REAL NOT NULL,
        content TEXT NOT NULL,
        embeds TEXT NOT NULL,
        meta TEXT NOT NULL,
        backside TEXT NOT NULL,
        children TEXT NOT NULL,
        parent TEXT,
        status TEXT NOT NULL,
        kinds TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `, (err) => {
      if (err) {
        console.error('Error creating core_nodes table:', err.message);
      } else {
        console.log('Core_nodes table created or already exists.');
      }
    });

    // Create index on parent for faster queries
    db.run(`
      CREATE INDEX IF NOT EXISTS idx_core_nodes_parent 
      ON core_nodes(parent);
    `, (err) => {
      if (err) {
        console.error('Error creating parent index:', err.message);
      }
    });

    // Create index on status for faster filtering
    db.run(`
      CREATE INDEX IF NOT EXISTS idx_core_nodes_status 
      ON core_nodes(status);
    `, (err) => {
      if (err) {
        console.error('Error creating status index:', err.message);
      }
    });

    // Create the task_nodes table for task-specific fields
    db.run(`
      CREATE TABLE IF NOT EXISTS task_nodes (
        node_id TEXT PRIMARY KEY,
        task_start TEXT,
        task_due TEXT,
        task_effort TEXT,
        task_assignees TEXT NOT NULL DEFAULT '[]',
        task_priority TEXT NOT NULL,
        task_status TEXT NOT NULL,
        task_deps TEXT NOT NULL DEFAULT '[]',
        FOREIGN KEY(node_id) REFERENCES core_nodes(id) ON DELETE CASCADE
      );
    `, (err) => {
      if (err) {
        console.error('Error creating task_nodes table:', err.message);
      } else {
        console.log('Task_nodes table created or already exists.');
      }
    });

    // Create the decision_nodes table for decision-specific fields
    db.run(`
      CREATE TABLE IF NOT EXISTS decision_nodes (
        node_id TEXT PRIMARY KEY,
        choices TEXT NOT NULL,
        selection TEXT,
        custom_text TEXT,
        routes TEXT NOT NULL DEFAULT '{}',
        FOREIGN KEY(node_id) REFERENCES core_nodes(id) ON DELETE CASCADE
      );
    `, (err) => {
      if (err) {
        console.error('Error creating decision_nodes table:', err.message);
      } else {
        console.log('Decision_nodes table created or already exists.');
      }
    });

    // Create the edges table (unchanged)
    db.run(`
      CREATE TABLE IF NOT EXISTS edges (
        id TEXT PRIMARY KEY,
        "from" TEXT NOT NULL,
        "to" TEXT NOT NULL,
        kind TEXT NOT NULL,
        strength REAL NOT NULL,
        label TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY("from") REFERENCES core_nodes(id) ON DELETE CASCADE,
        FOREIGN KEY("to") REFERENCES core_nodes(id) ON DELETE CASCADE
      );
    `, (err) => {
      if (err) {
        console.error('Error creating edges table:', err.message);
      } else {
        console.log('Edges table created or already exists.');
      }
    });

    // Create indexes for edges
    db.run(`
      CREATE INDEX IF NOT EXISTS idx_edges_from 
      ON edges("from");
    `, (err) => {
      if (err) {
        console.error('Error creating from index:', err.message);
      }
    });

    db.run(`
      CREATE INDEX IF NOT EXISTS idx_edges_to 
      ON edges("to");
    `, (err) => {
      if (err) {
        console.error('Error creating to index:', err.message);
      }
    });

    // Create the contexts table (unchanged)
    db.run(`
      CREATE TABLE IF NOT EXISTS contexts (
        id TEXT PRIMARY KEY,
        root TEXT,
        chain TEXT NOT NULL DEFAULT '[]',
        weights TEXT NOT NULL DEFAULT '{}',
        flags TEXT NOT NULL DEFAULT '{}',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `, (err) => {
      if (err) {
        console.error('Error creating contexts table:', err.message);
      } else {
        console.log('Contexts table created or already exists.');
      }
    });

    // Insert a single, initial context if it doesn't exist
    db.run(`
      INSERT OR IGNORE INTO contexts (id, root, chain, weights, flags)
      VALUES ('active-context-for-mvp', '', '[]', '{}', '{}');
    `, (err) => {
      if (err) {
        console.error('Error inserting initial context:', err.message);
      } else {
        console.log('Initial context setup complete.');
      }
    });

    // Create triggers to update the updated_at timestamp
    db.run(`
      CREATE TRIGGER IF NOT EXISTS update_core_nodes_timestamp 
      AFTER UPDATE ON core_nodes
      FOR EACH ROW
      BEGIN
        UPDATE core_nodes SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
      END;
    `, (err) => {
      if (err) {
        console.error('Error creating core_nodes trigger:', err.message);
      }
    });

    db.run(`
      CREATE TRIGGER IF NOT EXISTS update_contexts_timestamp 
      AFTER UPDATE ON contexts
      FOR EACH ROW
      BEGIN
        UPDATE contexts SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
      END;
    `, (err) => {
      if (err) {
        console.error('Error creating contexts trigger:', err.message);
      }
    });

    console.log('Normalized database setup complete.');
  });
};

export default normalizedSetupDb;