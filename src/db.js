import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixOriginalName } from './names.js';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = process.env.MASTERLAB_DATA || join(ROOT, 'data');
export const UPLOAD_DIR = join(DATA_DIR, 'uploads');
export const REF_DIR = join(DATA_DIR, 'refs');
export const MASTER_DIR = join(DATA_DIR, 'masters');
export const COVER_DIR = join(DATA_DIR, 'covers');
for (const d of [DATA_DIR, UPLOAD_DIR, REF_DIR, MASTER_DIR, COVER_DIR]) mkdirSync(d, { recursive: true });

export const db = new DatabaseSync(join(DATA_DIR, 'app.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    lang TEXT NOT NULL DEFAULT 'bg',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT '',
    original_name TEXT NOT NULL,
    original_path TEXT NOT NULL,
    ref_name TEXT,
    ref_path TEXT,
    meta_json TEXT,
    preset TEXT NOT NULL DEFAULT 'loud',
    mode TEXT NOT NULL DEFAULT 'auto',
    status TEXT NOT NULL DEFAULT 'queued',
    stage TEXT NOT NULL DEFAULT 'queued',
    error TEXT,
    analysis_json TEXT,
    ref_analysis_json TEXT,
    auto_params_json TEXT,
    params_json TEXT,
    master_analysis_json TEXT,
    master_wav TEXT,
    master_mp3 TEXT,
    master_native TEXT,
    master_native_bits INTEGER,
    master_version TEXT,
    tags_json TEXT,
    cover_path TEXT,
    first_params_json TEXT,
    duration REAL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id, created_at DESC);
`);

// Shared guest workspace (id = 0) for anonymous testing without an account.
db.prepare(`
  INSERT OR IGNORE INTO users (id, email, name, password_hash, lang, created_at)
  VALUES (0, 'guest@local', 'Гост', '!', 'bg', ?)
`).run(new Date().toISOString());

// Schema upgrades for databases created by older versions.
{
  const cols = db.prepare('PRAGMA table_info(projects)').all().map((c) => c.name);
  if (!cols.includes('master_native')) db.exec('ALTER TABLE projects ADD COLUMN master_native TEXT');
  if (!cols.includes('master_native_bits')) db.exec('ALTER TABLE projects ADD COLUMN master_native_bits INTEGER');
  if (!cols.includes('master_version')) db.exec('ALTER TABLE projects ADD COLUMN master_version TEXT');
  if (!cols.includes('tags_json')) db.exec('ALTER TABLE projects ADD COLUMN tags_json TEXT');
  if (!cols.includes('cover_path')) db.exec('ALTER TABLE projects ADD COLUMN cover_path TEXT');
  if (!cols.includes('first_params_json')) db.exec('ALTER TABLE projects ADD COLUMN first_params_json TEXT');
}

// One-time repair of filenames that were stored as mojibake (UTF-8 read as Latin-1).
{
  const rows = db.prepare('SELECT id, title, original_name, ref_name FROM projects').all();
  const upd = db.prepare('UPDATE projects SET title = ?, original_name = ?, ref_name = ? WHERE id = ?');
  for (const r of rows) {
    const newOrig = fixOriginalName(r.original_name);
    const newRef = r.ref_name ? fixOriginalName(r.ref_name) : r.ref_name;
    const oldBase = String(r.original_name || '').replace(/\.[^.]+$/, '');
    const newBase = String(newOrig || '').replace(/\.[^.]+$/, '');
    const newTitle = r.title === oldBase ? newBase : fixOriginalName(r.title);
    if (newOrig !== r.original_name || newRef !== r.ref_name || newTitle !== r.title) {
      upd.run(newTitle, newOrig, newRef, r.id);
    }
  }
}

const PROJECT_FIELDS = new Set([
  'title', 'ref_name', 'ref_path', 'meta_json', 'preset', 'mode', 'status', 'stage',
  'error', 'analysis_json', 'ref_analysis_json', 'auto_params_json', 'params_json',
  'master_analysis_json', 'master_wav', 'master_mp3', 'master_native', 'master_native_bits',
  'master_version', 'tags_json', 'cover_path', 'duration', 'updated_at',
]);

export function updateProject(id, fields) {
  const keys = Object.keys(fields).filter((k) => PROJECT_FIELDS.has(k));
  if (!keys.length) return;
  const sql = `UPDATE projects SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`;
  db.prepare(sql).run(...keys.map((k) => fields[k] ?? null), id);
}

export function getProject(id) {
  return db.prepare('SELECT * FROM projects WHERE id = ?').get(id) || null;
}

export function listProjects(userId) {
  return db.prepare(`
    SELECT p.id, p.title, p.original_name, p.ref_name, p.preset, p.mode, p.status, p.stage,
           p.error, p.duration, p.created_at, p.updated_at, p.master_analysis_json,
           p.params_json, (p.master_wav IS NOT NULL) AS has_master
    FROM projects p WHERE p.user_id = ? ORDER BY p.created_at DESC
  `).all(userId);
}

export function deleteProjectRow(id) {
  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
}

export function createUser(email, name, passwordHash, lang = 'bg') {
  const r = db.prepare(
    'INSERT INTO users (email, name, password_hash, lang, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(email, name, passwordHash, lang, new Date().toISOString());
  return Number(r.lastInsertRowid);
}

export function findUserByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) || null;
}

export function findUserById(id) {
  return db.prepare('SELECT id, email, name, lang, created_at FROM users WHERE id = ?').get(id) || null;
}

export function createSession(token, userId, ttlMs = 30 * 24 * 3600 * 1000) {
  const now = Date.now();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(token, userId, now + ttlMs, new Date(now).toISOString());
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
}

export function getSessionUser(token) {
  if (!token) return null;
  const row = db.prepare(`
    SELECT u.id, u.email, u.name, u.lang, s.expires_at
    FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?
  `).get(token);
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return { id: row.id, email: row.email, name: row.name, lang: row.lang };
}

export function deleteSession(token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}
