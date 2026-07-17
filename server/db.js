import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * Base de données locale (SQLite intégré à Node 22, aucun module natif).
 * Le fichier vit à côté du serveur : server/virtuabet.db
 * En production, on remplacerait par PostgreSQL sans toucher aux requêtes SQL.
 */

const here = dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.DB_PATH || join(here, 'virtuabet.db');

export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    pseudo        TEXT NOT NULL,
    pseudo_norm   TEXT NOT NULL UNIQUE,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    avatar        TEXT NOT NULL DEFAULT '⚽',
    balance       INTEGER NOT NULL DEFAULT 1000,
    created_at    TEXT NOT NULL,
    bets_placed   INTEGER NOT NULL DEFAULT 0,
    bets_won      INTEGER NOT NULL DEFAULT 0,
    bets_lost     INTEGER NOT NULL DEFAULT 0,
    total_winnings INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS matches (
    id               TEXT PRIMARY KEY,
    competition      TEXT NOT NULL,
    competition_code TEXT NOT NULL,
    matchday         INTEGER,
    home_team        TEXT NOT NULL,
    away_team        TEXT NOT NULL,
    home_crest       TEXT,
    away_crest       TEXT,
    kickoff          TEXT NOT NULL,
    status           TEXT NOT NULL,
    score_home       INTEGER,
    score_away       INTEGER,
    odds_json        TEXT NOT NULL DEFAULT '{}',
    players_json     TEXT NOT NULL DEFAULT '[]',
    scorers_json     TEXT,
    settled          INTEGER NOT NULL DEFAULT 0,
    is_demo          INTEGER NOT NULL DEFAULT 0,
    demo_result_json TEXT,
    updated_at       TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bets (
    id            TEXT PRIMARY KEY,
    user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type          TEXT NOT NULL,
    stake         INTEGER NOT NULL,
    total_odds    REAL NOT NULL,
    potential_win INTEGER NOT NULL,
    status        TEXT NOT NULL,
    placed_at     TEXT NOT NULL,
    settled_at    TEXT
  );

  CREATE TABLE IF NOT EXISTS bet_legs (
    id              TEXT PRIMARY KEY,
    bet_id          TEXT NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
    match_id        TEXT NOT NULL,
    match_label     TEXT NOT NULL,
    market          TEXT NOT NULL,
    selection       TEXT NOT NULL,
    selection_label TEXT NOT NULL,
    odds            REAL NOT NULL,
    status          TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS friendships (
    a TEXT NOT NULL,
    b TEXT NOT NULL,
    PRIMARY KEY (a, b)
  );

  CREATE TABLE IF NOT EXISTS friend_requests (
    id         TEXT PRIMARY KEY,
    from_id    TEXT NOT NULL,
    to_id      TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE(from_id, to_id)
  );

  CREATE INDEX IF NOT EXISTS idx_bets_user ON bets(user_id);
  CREATE INDEX IF NOT EXISTS idx_legs_bet ON bet_legs(bet_id);
  CREATE INDEX IF NOT EXISTS idx_legs_match ON bet_legs(match_id);
`);

// Migrations légères pour les bases déjà créées (ALTER échoue si la colonne
// existe déjà → on ignore l'erreur).
for (const alter of [
  'ALTER TABLE matches ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE matches ADD COLUMN demo_result_json TEXT',
  'ALTER TABLE users ADD COLUMN last_bonus_at TEXT',
  'ALTER TABLE users ADD COLUMN bonus_streak INTEGER NOT NULL DEFAULT 0',
]) {
  try {
    db.exec(alter);
  } catch {
    // colonne déjà présente
  }
}

/**
 * Normalisation pour recherche et unicité : minuscule, sans accents.
 * « Léa » et « lea » deviennent identiques (corrige un bug de l'audit).
 */
export function norm(text) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Convertit une ligne SQL en User (données privées de l'utilisateur connecté). */
export function toUser(row) {
  return {
    id: row.id,
    pseudo: row.pseudo,
    email: row.email,
    avatar: row.avatar,
    balance: row.balance,
    createdAt: row.created_at,
    stats: {
      betsPlaced: row.bets_placed,
      betsWon: row.bets_won,
      betsLost: row.bets_lost,
      totalWinnings: row.total_winnings,
    },
  };
}

/** Profil public (jamais d'email ni de hash). */
export function toPublicUser(row) {
  return {
    id: row.id,
    pseudo: row.pseudo,
    avatar: row.avatar,
    balance: row.balance,
    totalWinnings: row.total_winnings,
    betsWon: row.bets_won,
  };
}
