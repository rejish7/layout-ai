import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'app.db');

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

export function initializeDatabase() {
  // Providers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS providers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      auth_type TEXT NOT NULL,
      base_url TEXT,
      is_local INTEGER DEFAULT 0,
      config TEXT,
      created_at INTEGER DEFAULT (unixepoch('now'))
    );
  `);

  // Credentials table (encrypted)
  db.exec(`
    CREATE TABLE IF NOT EXISTS credentials (
      id TEXT PRIMARY KEY,
      provider_id TEXT NOT NULL,
      api_key TEXT,
      access_token TEXT,
      refresh_token TEXT,
      subscription_tier TEXT,
      expires_at INTEGER,
      metadata TEXT,
      created_at INTEGER DEFAULT (unixepoch('now')),
      updated_at INTEGER DEFAULT (unixepoch('now')),
      FOREIGN KEY (provider_id) REFERENCES providers(id)
    );
  `);

  // Models table
  db.exec(`
    CREATE TABLE IF NOT EXISTS models (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      provider_id TEXT NOT NULL,
      context_window INTEGER,
      cost_per_1k_input REAL DEFAULT 0,
      cost_per_1k_output REAL DEFAULT 0,
      is_available INTEGER DEFAULT 1,
      tier TEXT,
      created_at INTEGER DEFAULT (unixepoch('now')),
      FOREIGN KEY (provider_id) REFERENCES providers(id)
    );
  `);

  // Workspaces table
  db.exec(`
    CREATE TABLE IF NOT EXISTS workspaces (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at INTEGER DEFAULT (unixepoch('now')),
      updated_at INTEGER DEFAULT (unixepoch('now'))
    );
  `);

  // Conversations table
  db.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      provider_id TEXT NOT NULL,
      model_name TEXT NOT NULL,
      title TEXT,
      created_at INTEGER DEFAULT (unixepoch('now')),
      updated_at INTEGER DEFAULT (unixepoch('now')),
      FOREIGN KEY (workspace_id) REFERENCES workspaces(id),
      FOREIGN KEY (provider_id) REFERENCES providers(id)
    );
  `);

  // Messages table
  db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      tokens_in INTEGER DEFAULT 0,
      tokens_out INTEGER DEFAULT 0,
      cost REAL DEFAULT 0,
      model TEXT,
      created_at INTEGER DEFAULT (unixepoch('now')),
      FOREIGN KEY (conversation_id) REFERENCES conversations(id)
    );
  `);

  // Usage stats table
  db.exec(`
    CREATE TABLE IF NOT EXISTS usage_stats (
      id TEXT PRIMARY KEY,
      provider_id TEXT NOT NULL,
      date TEXT NOT NULL,
      total_tokens INTEGER DEFAULT 0,
      total_cost REAL DEFAULT 0,
      models_used TEXT,
      created_at INTEGER DEFAULT (unixepoch('now')),
      FOREIGN KEY (provider_id) REFERENCES providers(id),
      UNIQUE(provider_id, date)
    );
  `);

  console.log('✅ Database initialized');
}
