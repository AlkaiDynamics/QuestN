"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const sqlite3_1 = __importDefault(require("sqlite3"));
const path_1 = require("path");
// Use a file-based database for persistence
const dbPath = (0, path_1.resolve)(__dirname, '../../questn_mvp.db');
const db = new sqlite3_1.default.Database(dbPath, (err) => {
    if (err) {
        console.error('Error connecting to SQLite database:', err.message);
    }
    else {
        console.log('Connected to the SQLite database.');
    }
});
// Enable foreign key constraints
db.run('PRAGMA foreign_keys = ON;', (err) => {
    if (err) {
        console.error('Error enabling foreign keys:', err.message);
    }
    else {
        console.log('Foreign keys enabled.');
    }
});
exports.default = db;
//# sourceMappingURL=sqlite.js.map