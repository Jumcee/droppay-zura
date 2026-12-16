import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL, bio TEXT NOT NULL DEFAULT '', store_slug TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, creator_id TEXT NOT NULL REFERENCES users(id), title TEXT NOT NULL,
  description TEXT NOT NULL, cover_key TEXT, cover_type TEXT, file_key TEXT NOT NULL,
  file_name TEXT NOT NULL, file_size INTEGER NOT NULL, price TEXT NOT NULL,
  asset TEXT NOT NULL CHECK (asset = 'CKB'), published INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
-- The file a buyer paid for is copied onto the purchase, so later edits cannot swap it.
CREATE TABLE IF NOT EXISTS purchases (
  id TEXT PRIMARY KEY, token_hash TEXT NOT NULL, product_id TEXT NOT NULL REFERENCES products(id),
  creator_id TEXT NOT NULL REFERENCES users(id), product_title TEXT NOT NULL,
  file_key TEXT NOT NULL, file_name TEXT NOT NULL, expected_amount TEXT NOT NULL, asset TEXT NOT NULL,
  currency TEXT NOT NULL, status TEXT NOT NULL, status_detail TEXT,
  fiber_payment_hash TEXT UNIQUE, fiber_invoice TEXT UNIQUE, invoice_expiry INTEGER,
  verified_at INTEGER, fulfilled_at INTEGER, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS download_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, purchase_id TEXT NOT NULL REFERENCES purchases(id),
  timestamp INTEGER NOT NULL, result TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_products_creator ON products(creator_id);
CREATE INDEX IF NOT EXISTS idx_purchases_creator ON purchases(creator_id);
`;

// Opened lazily so that `next build` never touches the database.
export function db() {
  if (!globalThis.__droppayDb) {
    fs.mkdirSync(path.join(DATA_DIR, 'files'), { recursive: true });
    const d = new DatabaseSync(path.join(DATA_DIR, 'droppay.db'));
    d.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
    d.exec(SCHEMA);
    globalThis.__droppayDb = d;
  }
  return globalThis.__droppayDb;
}
export const get = (sql, ...a) => db().prepare(sql).get(...a);
export const all = (sql, ...a) => db().prepare(sql).all(...a);
export const run = (sql, ...a) => db().prepare(sql).run(...a);
