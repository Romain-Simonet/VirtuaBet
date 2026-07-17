import { Router } from 'express';
import { db, norm, toUser } from '../db.js';
import {
  COOKIE_NAME,
  endSession,
  hashPassword,
  newId,
  sessionUser,
  startSession,
  verifyPassword,
} from '../auth.js';
import { HttpError, ah } from '../util.js';
import {
  STARTING_BALANCE,
  validateEmail,
  validatePassword,
  validatePseudo,
} from '../validation.js';

export const authRouter = Router();

const findByNorm = db.prepare('SELECT * FROM users WHERE pseudo_norm = ?');
const findByEmail = db.prepare('SELECT * FROM users WHERE email = ?');
const insertUser = db.prepare(`
  INSERT INTO users (id, pseudo, pseudo_norm, email, password_hash, avatar, balance, created_at)
  VALUES (@id, @pseudo, @pseudo_norm, @email, @password_hash, @avatar, @balance, @created_at)
`);

authRouter.post(
  '/register',
  ah(async (req, res) => {
    const pseudo = String(req.body?.pseudo ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    validatePseudo(pseudo);
    validateEmail(email);
    validatePassword(password);

    if (findByNorm.get(norm(pseudo))) throw new HttpError('Ce pseudo est déjà pris.');
    if (findByEmail.get(email)) throw new HttpError('Un compte existe déjà avec cet email.');

    const row = {
      id: newId('user'),
      pseudo,
      pseudo_norm: norm(pseudo),
      email,
      password_hash: await hashPassword(password),
      avatar: '⚽',
      balance: STARTING_BALANCE,
      created_at: new Date().toISOString(),
    };
    insertUser.run(row);
    startSession(res, row.id);
    res.status(201).json(toUser({ ...row, bets_placed: 0, bets_won: 0, bets_lost: 0, total_winnings: 0 }));
  }),
);

authRouter.post(
  '/login',
  ah(async (req, res) => {
    const identifier = String(req.body?.identifier ?? '').trim();
    const password = String(req.body?.password ?? '');
    const needle = norm(identifier);

    const user = findByNorm.get(needle) ?? findByEmail.get(identifier.toLowerCase());
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      throw new HttpError('Identifiants incorrects.', 401);
    }

    startSession(res, user.id);
    res.json(toUser(user));
  }),
);

authRouter.post('/logout', (req, res) => {
  endSession(req, res);
  res.status(204).end();
});

authRouter.get('/me', (req, res) => {
  const user = sessionUser(req);
  if (!user) {
    res.status(401).json({ message: 'Non connecté.' });
    return;
  }
  res.json(toUser(user));
});

export { COOKIE_NAME };
