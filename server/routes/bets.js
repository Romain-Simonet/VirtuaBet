import { Router } from 'express';
import { db } from '../db.js';
import { newId, requireSession } from '../auth.js';
import { HttpError, ah } from '../util.js';
import { toMatch } from './matches.js';
import { marketGroup, matchLabel, resolveSelection } from '../markets.js';

export const betsRouter = Router();
betsRouter.use(requireSession);

const MAX_LEGS = 12;

const findMatch = db.prepare('SELECT * FROM matches WHERE id = ?');
const matchResultStmt = db.prepare(
  'SELECT status, score_home, score_away, scorers_json FROM matches WHERE id = ?',
);
const findUser = db.prepare('SELECT * FROM users WHERE id = ?');
const insertBet = db.prepare(`
  INSERT INTO bets (id, user_id, type, stake, total_odds, potential_win, status, placed_at)
  VALUES (@id, @user_id, @type, @stake, @total_odds, @potential_win, 'pending', @placed_at)
`);
const insertLeg = db.prepare(`
  INSERT INTO bet_legs (id, bet_id, match_id, match_label, market, selection, selection_label, odds, status)
  VALUES (@id, @bet_id, @match_id, @match_label, @market, @selection, @selection_label, @odds, 'pending')
`);
const debitBalance = db.prepare(
  'UPDATE users SET balance = balance - ?, bets_placed = bets_placed + 1 WHERE id = ? AND balance >= ?',
);

/** Lignes bet + legs → objet Bet du contrat. */
function toBet(betRow, legRows) {
  return {
    id: betRow.id,
    type: betRow.type,
    stake: betRow.stake,
    totalOdds: betRow.total_odds,
    potentialWin: betRow.potential_win,
    status: betRow.status,
    placedAt: betRow.placed_at,
    settledAt: betRow.settled_at ?? undefined,
    legs: legRows.map((l) => {
      const m = matchResultStmt.get(l.match_id);
      const finished = m && m.status === 'finished' && m.score_home != null;
      return {
        matchId: l.match_id,
        matchLabel: l.match_label,
        market: l.market,
        selection: l.selection,
        selectionLabel: l.selection_label,
        odds: l.odds,
        status: l.status,
        matchScore: finished ? { home: m.score_home, away: m.score_away } : undefined,
        matchScorers: finished && m.scorers_json ? JSON.parse(m.scorers_json) : undefined,
      };
    }),
  };
}

betsRouter.post(
  '/',
  ah((req, res) => {
    const stake = Math.floor(Number(req.body?.stake));
    const selections = Array.isArray(req.body?.selections) ? req.body.selections : [];

    // Validation APRÈS troncature (corrige le bug audit « mise 0,7 »).
    if (!Number.isFinite(stake) || stake < 1) {
      throw new HttpError('La mise doit être d’au moins 1 VC.');
    }
    if (selections.length < 1 || selections.length > MAX_LEGS) {
      throw new HttpError(`Un coupon contient de 1 à ${MAX_LEGS} sélections.`);
    }

    // Résolution des jambes (cotes re-résolues côté serveur → non falsifiables).
    const seenExact = new Set(); // matchId:market:selection (doublon exact)
    const seenSlots = new Set(); // matchId:market (un seul choix par marché non-buteur)
    const legs = [];
    let totalOdds = 1;
    const now = Date.now();

    for (const sel of selections) {
      const row = findMatch.get(String(sel?.matchId ?? ''));
      if (!row) throw new HttpError('Match introuvable.', 404);

      const match = toMatch(row);
      if (match.status !== 'scheduled' || new Date(match.kickoff).getTime() <= now) {
        throw new HttpError(`Les paris sont fermés pour ${matchLabel(match)}.`);
      }

      const { odds, selectionLabel } = resolveSelection(match, sel.market, sel.selection);
      if (!Number.isFinite(odds) || odds <= 1) {
        throw new HttpError('Cote indisponible pour cette sélection.');
      }

      // Compatibilité : pas de doublon, et une seule sélection par GROUPE corrélé
      // (sauf buteur, où plusieurs joueurs sont autorisés). Interdit home ET away,
      // ou résultat ET double chance (marchés qui portent sur le même événement).
      const exact = `${row.id}:${sel.market}:${sel.selection}`;
      if (seenExact.has(exact)) throw new HttpError('Sélection en double dans le coupon.');
      seenExact.add(exact);
      if (sel.market !== 'scorer') {
        const slot = `${row.id}:${marketGroup(sel.market)}`;
        if (seenSlots.has(slot)) {
          throw new HttpError(
            `Sélections incompatibles sur ${matchLabel(match)} : ces cotes portent sur le même résultat.`,
          );
        }
        seenSlots.add(slot);
      }

      legs.push({
        matchId: match.id,
        matchLabel: matchLabel(match),
        market: sel.market,
        selection: sel.selection,
        selectionLabel,
        odds,
      });
      totalOdds *= odds;
    }

    totalOdds = Math.round(totalOdds * 100) / 100;
    // +1e-9 : évite que floor(100 × 2.28) tombe à 227 (2.28×100 = 227.9999… en flottant).
    const potentialWin = Math.floor(stake * totalOdds + 1e-9);
    const type = legs.length === 1 ? 'simple' : 'combo';

    const user = findUser.get(req.user.id);
    if (stake > user.balance) throw new HttpError('Solde insuffisant pour cette mise.');

    const betId = newId('bet');
    const placedAt = new Date().toISOString();

    // Transaction atomique : débit conditionnel + création du coupon et des jambes.
    db.exec('BEGIN');
    try {
      const debit = debitBalance.run(stake, user.id, stake);
      if (debit.changes === 0) throw new HttpError('Solde insuffisant pour cette mise.');
      insertBet.run({
        id: betId,
        user_id: user.id,
        type,
        stake,
        total_odds: totalOdds,
        potential_win: potentialWin,
        placed_at: placedAt,
      });
      for (const leg of legs) {
        insertLeg.run({
          id: newId('leg'),
          bet_id: betId,
          match_id: leg.matchId,
          match_label: leg.matchLabel,
          market: leg.market,
          selection: leg.selection,
          selection_label: leg.selectionLabel,
          odds: leg.odds,
        });
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const betRow = db.prepare('SELECT * FROM bets WHERE id = ?').get(betId);
    const legRows = db.prepare('SELECT * FROM bet_legs WHERE bet_id = ?').all(betId);
    res.status(201).json(toBet(betRow, legRows));
  }),
);

betsRouter.get('/', (req, res) => {
  const betRows = db
    .prepare('SELECT * FROM bets WHERE user_id = ? ORDER BY placed_at DESC')
    .all(req.user.id);
  const legStmt = db.prepare('SELECT * FROM bet_legs WHERE bet_id = ?');
  res.json(betRows.map((b) => toBet(b, legStmt.all(b.id))));
});

export { toBet };
