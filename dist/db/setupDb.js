"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const sqlite_1 = __importDefault(require("./sqlite"));
/**
 * Initializes the SQLite database and creates the necessary tables for the MVP.
 * This function will be called once when the application starts.
 */
const setupDb = () => {
    sqlite_1.default.serialize(() => {
        // Create the denormalized nodes table
        sqlite_1.default.run(`
      CREATE TABLE IF NOT EXISTS nodes (
        id TEXT PRIMARY KEY,
        level TEXT,
        weight REAL,
        content TEXT,
        embeds TEXT,
        meta TEXT,
        backside TEXT,
        children TEXT,
        parent TEXT,
        status TEXT,
        kinds TEXT,
        -- TaskNode specific fields
        task_start TEXT,
        task_due TEXT,
        task_effort TEXT,
        task_assignees TEXT,
        task_priority TEXT,
        task_status TEXT,
        task_deps TEXT,
        -- DecisionNode specific fields
        choices TEXT,
        selection TEXT,
        customText TEXT,
        routes TEXT
      );
    `, (err) => {
            if (err) {
                console.error('Error creating nodes table:', err.message);
            }
            else {
                console.log('Nodes table created or already exists.');
            }
        });
        // Create the edges table
        sqlite_1.default.run(`
      CREATE TABLE IF NOT EXISTS edges (
        id TEXT PRIMARY KEY,
        "from" TEXT,
        "to" TEXT,
        kind TEXT,
        strength REAL,
        label TEXT,
        FOREIGN KEY("from") REFERENCES nodes(id),
        FOREIGN KEY("to") REFERENCES nodes(id)
      );
    `, (err) => {
            if (err) {
                console.error('Error creating edges table:', err.message);
            }
            else {
                console.log('Edges table created or already exists.');
            }
        });
        // Create the contexts table
        sqlite_1.default.run(`
      CREATE TABLE IF NOT EXISTS contexts (
        id TEXT PRIMARY KEY,
        root TEXT,
        chain TEXT,
        weights TEXT,
        flags TEXT
      );
    `, (err) => {
            if (err) {
                console.error('Error creating contexts table:', err.message);
            }
            else {
                console.log('Contexts table created or already exists.');
            }
        });
        // Insert a single, initial context if it doesn't exist
        sqlite_1.default.run(`
      INSERT OR IGNORE INTO contexts (id, root, chain, weights, flags)
      VALUES ('active-context-for-mvp', '', '[]', '{}', '{}');
    `, (err) => {
            if (err) {
                console.error('Error inserting initial context:', err.message);
            }
            else {
                console.log('Initial context setup complete.');
            }
        });
        console.log('Database setup complete.');
    });
};
exports.default = setupDb;
//# sourceMappingURL=setupDb.js.map