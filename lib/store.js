// Tiny JSON store with atomic writes + rotating backups. No dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedDb } from './data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = process.env.NOXXO_DATA_DIR || path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const MAX_BACKUPS = 30;

let db = null;
let chain = Promise.resolve();

export function dbFile() { return DB_FILE; }

export function load() {
  if (db) return db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    try {
      db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    } catch (err) {
      const bad = `${DB_FILE}.broken-${Date.now()}`;
      fs.copyFileSync(DB_FILE, bad);
      console.error(`[store] db.json unreadable (${err.message}). Copied to ${bad} and seeded a fresh database.`);
      db = seedDb();
      writeNow();
    }
  } else {
    db = seedDb();
    writeNow();
    console.log(`[store] seeded a new database at ${DB_FILE}`);
  }
  return db;
}

function writeNow() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    try {
      fs.copyFileSync(DB_FILE, path.join(BACKUP_DIR, `db-${stamp}.json`));
      const files = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith('db-')).sort();
      for (const f of files.slice(0, Math.max(0, files.length - MAX_BACKUPS))) {
        fs.unlinkSync(path.join(BACKUP_DIR, f));
      }
    } catch (e) { console.error('[store] backup failed:', e.message); }
  }
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

// Serialised save: concurrent requests never interleave writes.
export function save() {
  chain = chain.then(() => writeNow()).catch((e) => console.error('[store] save failed:', e.message));
  return chain;
}

export async function update(fn) {
  const d = load();
  const out = fn(d);
  await save();
  return out;
}

export function nextOrderNumber(d) {
  d.counters = d.counters || { order: 0 };
  d.counters.order = (d.counters.order || 0) + 1;
  const year = new Date().getFullYear();
  return `NX-${year}-${String(d.counters.order).padStart(4, '0')}`;
}
