import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

import { fileURLToPath } from 'url';

// Simule __dirname pour les modules ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '../..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const db = new Database('./data/database.db');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pseudo TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    two_fa_secret TEXT DEFAULT '',
    is_2fa_enabled BOOLEAN DEFAULT 0,
    favorite_language TEXT DEFAULT 'en',
    avatar_url TEXT DEFAULT '/static/avatars/no_picture_profile.png',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    contact_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'added',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (owner_id, contact_id),
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (contact_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Table pour stocker l'historique et les statistiques du joueur
db.exec(`
  CREATE TABLE IF NOT EXISTS user_stats (
    user_id INTEGER PRIMARY KEY,
    victories INTEGER DEFAULT 0,
    defeats INTEGER DEFAULT 0,
    goals_scored INTEGER DEFAULT 0,
    goals_received INTEGER DEFAULT 0,
    last_matches TEXT DEFAULT '[]', -- JSON array des 5 derniers matchs
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

