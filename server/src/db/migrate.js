import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Runs the schema. Safe to call on every boot because every statement
 * uses IF NOT EXISTS. This keeps Railway deploys zero-config.
 */
export const runMigrations = async () => {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf-8');
  await pool.query(sql);
  console.log('[db] Migrations applied successfully.');
};
