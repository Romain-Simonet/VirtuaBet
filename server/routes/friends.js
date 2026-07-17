import { Router } from 'express';
import { db, norm, toPublicUser } from '../db.js';
import { newId, requireSession } from '../auth.js';
import { HttpError, ah } from '../util.js';

export const friendsRouter = Router();

const findById = db.prepare('SELECT * FROM users WHERE id = ?');
const allFriendshipsOf = db.prepare('SELECT * FROM friendships WHERE a = ? OR b = ?');

function friendIdsOf(userId) {
  return allFriendshipsOf
    .all(userId, userId)
    .map((f) => (f.a === userId ? f.b : f.a));
}

function areFriends(x, y) {
  return db
    .prepare('SELECT 1 FROM friendships WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)')
    .get(x, y, y, x) != null;
}

function publicById(id) {
  const row = findById.get(id);
  return row ? toPublicUser(row) : null;
}

// ── Recherche de joueurs (insensible aux accents — corrige le bug audit) ──────
export const searchRouter = Router();
searchRouter.use(requireSession);
searchRouter.get('/search', (req, res) => {
  const q = norm(String(req.query.q ?? ''));
  if (q.length < 2) {
    res.json([]);
    return;
  }
  const rows = db
    .prepare('SELECT * FROM users WHERE pseudo_norm LIKE ? AND id != ? LIMIT 10')
    .all(`%${q}%`, req.user.id);
  res.json(rows.map(toPublicUser));
});

// ── Amis / demandes / podium ─────────────────────────────────────────────────
friendsRouter.use(requireSession);

friendsRouter.get('/', (req, res) => {
  res.json(friendIdsOf(req.user.id).map(publicById).filter(Boolean));
});

/** Demandes REÇUES. */
friendsRouter.get('/requests', (req, res) => {
  const rows = db.prepare('SELECT * FROM friend_requests WHERE to_id = ?').all(req.user.id);
  const out = rows
    .map((r) => {
      const from = publicById(r.from_id);
      return from ? { id: r.id, from, createdAt: r.created_at } : null;
    })
    .filter(Boolean);
  res.json(out);
});

/** Demandes ENVOYÉES en attente (corrige l'audit : le bouton peut refléter l'état). */
friendsRouter.get('/requests/sent', (req, res) => {
  const rows = db.prepare('SELECT to_id FROM friend_requests WHERE from_id = ?').all(req.user.id);
  res.json(rows.map((r) => publicById(r.to_id)).filter(Boolean));
});

friendsRouter.post(
  '/requests',
  ah((req, res) => {
    const target = findById.get(String(req.body?.userId ?? ''));
    if (!target) throw new HttpError('Utilisateur introuvable.', 404);
    if (target.id === req.user.id) throw new HttpError('Vous ne pouvez pas vous ajouter vous-même.');
    if (areFriends(req.user.id, target.id)) throw new HttpError('Vous êtes déjà amis.');

    const existing = db
      .prepare(
        'SELECT 1 FROM friend_requests WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)',
      )
      .get(req.user.id, target.id, target.id, req.user.id);
    if (existing) throw new HttpError('Une demande est déjà en attente entre vous.');

    db.prepare(
      'INSERT INTO friend_requests (id, from_id, to_id, created_at) VALUES (?, ?, ?, ?)',
    ).run(newId('req'), req.user.id, target.id, new Date().toISOString());
    res.status(204).end();
  }),
);

friendsRouter.post(
  '/requests/:id/respond',
  ah((req, res) => {
    const request = db
      .prepare('SELECT * FROM friend_requests WHERE id = ? AND to_id = ?')
      .get(req.params.id, req.user.id);
    if (!request) throw new HttpError('Demande introuvable.', 404);

    if (req.body?.accept && !areFriends(request.from_id, request.to_id)) {
      db.prepare('INSERT INTO friendships (a, b) VALUES (?, ?)').run(
        request.from_id,
        request.to_id,
      );
    }
    db.prepare('DELETE FROM friend_requests WHERE id = ?').run(request.id);
    res.status(204).end();
  }),
);

friendsRouter.delete(
  '/:id',
  ah((req, res) => {
    const friendId = req.params.id;
    db.prepare(
      'DELETE FROM friendships WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)',
    ).run(req.user.id, friendId, friendId, req.user.id);
    res.status(204).end();
  }),
);

/** Classement : moi + mes amis, triés par solde décroissant. */
friendsRouter.get('/leaderboard', (req, res) => {
  const me = publicById(req.user.id);
  const friends = friendIdsOf(req.user.id).map(publicById).filter(Boolean);
  res.json([me, ...friends].filter(Boolean).sort((x, y) => y.balance - x.balance));
});
