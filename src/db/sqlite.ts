import { open, Database } from 'sqlite';
import sqlite3 from 'sqlite3';
import { resolve } from 'path';

const dbPath = resolve(__dirname, '../../questn_mvp.db');

let dbInstance: Database | null = null;

export async function getDb(): Promise<Database> {
  if (!dbInstance) {
    dbInstance = await open({
      filename: dbPath,
      driver: sqlite3.Database
    });
    await dbInstance.run('PRAGMA foreign_keys = ON;');
  }
  return dbInstance;
}