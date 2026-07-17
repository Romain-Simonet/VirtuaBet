import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db } from './db.js';

/**
 * Authentification par cookie de session httpOnly (même origine → SameSite=Lax
 * suffit, pas de CORS). Mots de passe hachés avec bcrypt (remplace le SHA-256
 * de démo de l'ancien mock).
 */

export const COOKIE_NAME = 'vb_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours

export function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function newId(prefix) {
  return `${prefix}_${randomUUID()}`;
}

const insertSession = db.prepare(
  'INSERT INTO sessions (id, user_id, created_at) VALUES (?, ?, ?)',
);
const deleteSession = db.prepare('DELETE FROM sessions WHERE id = ?');
const findSession = db.prepare(
  `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
);

/** Crée une session et pose le cookie sur la réponse. */
export function startSession(res, userId) {
  const token = randomBytes(32).toString('hex');
  insertSession.run(token, userId, new Date().toISOString());
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
  });
}

export function endSession(req, res) {
  const token = req.cookies?.[COOKIE_NAME];
  if (token) deleteSession.run(token);
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

/** Renvoie la ligne utilisateur de la session, ou null. */
export function sessionUser(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  return findSession.get(token) ?? null;
}

/** Middleware : 401 si non connecté, sinon attache req.user (ligne SQL). */
export function requireSession(req, res, next) {
  const user = sessionUser(req);
  if (!user) {
    res.status(401).json({ message: 'Session expirée. Veuillez vous reconnecter.' });
    return;
  }
  req.user = user;
  next();
}
