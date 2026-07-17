import { Router } from 'express';
import { db, norm, toUser } from '../db.js';
import { hashPassword, requireSession, verifyPassword } from '../auth.js';
import { HttpError, ah } from '../util.js';
import {
  validateAvatar,
  validateEmail,
  validatePassword,
  validatePseudo,
} from '../validation.js';

export const profileRouter = Router();
profileRouter.use(requireSession);

const findById = db.prepare('SELECT * FROM users WHERE id = ?');
const findByNormOther = db.prepare(
  'SELECT id FROM users WHERE pseudo_norm = ? AND id != ?',
);
const findByEmailOther = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?');

profileRouter.patch(
  '/me',
  ah(async (req, res) => {
    // Read-modify-write sur la ligne fraîche : on ne réécrit que les champs
    // fournis (corrige le bug « lost update » de l'ancien mock).
    const id = req.user.id;
    const changes = req.body ?? {};

    if (changes.pseudo !== undefined) {
      const pseudo = String(changes.pseudo).trim();
      validatePseudo(pseudo);
      if (findByNormOther.get(norm(pseudo), id)) throw new HttpError('Ce pseudo est déjà pris.');
      db.prepare('UPDATE users SET pseudo = ?, pseudo_norm = ? WHERE id = ?').run(
        pseudo,
        norm(pseudo),
        id,
      );
    }

    if (changes.email !== undefined) {
      const email = String(changes.email).trim().toLowerCase();
      validateEmail(email);
      if (findByEmailOther.get(email, id)) {
        throw new HttpError('Un compte existe déjà avec cet email.');
      }
      db.prepare('UPDATE users SET email = ? WHERE id = ?').run(email, id);
    }

    if (changes.avatar !== undefined) {
      validateAvatar(changes.avatar); // corrige le bug audit : avatar non validé
      db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(changes.avatar, id);
    }

    res.json(toUser(findById.get(id)));
  }),
);

profileRouter.post(
  '/me/password',
  ah(async (req, res) => {
    const user = findById.get(req.user.id);
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');

    if (!(await verifyPassword(currentPassword, user.password_hash))) {
      throw new HttpError('Mot de passe actuel incorrect.');
    }
    validatePassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
      await hashPassword(newPassword),
      user.id,
    );
    res.status(204).end();
  }),
);

profileRouter.get('/me/balance', (req, res) => {
  const user = findById.get(req.user.id);
  res.json({ balance: user.balance });
});
