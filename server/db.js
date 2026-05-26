import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, 'database.sqlite');
const schemaPath = path.resolve(__dirname, 'db', 'schema.sql');

let db = null;

export async function getDb() {
  if (db) return db;

  // Ensure sqlite3 verbose mode
  sqlite3.verbose();

  db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  // Enable foreign key support
  await db.run('PRAGMA foreign_keys = ON;');

  // Check if tables exist, if not run schema
  const tableCheck = await db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='users';");
  if (!tableCheck) {
    console.log("Database tables not found. Initializing schema...");
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    // split queries by semi-colon to execute sequentially (since exec can run multiple, but it's cleaner)
    await db.exec(schemaSql);
    console.log("Schema initialized successfully.");
  }

  return db;
}
