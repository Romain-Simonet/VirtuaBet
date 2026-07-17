import { db } from './db.js';
import { toMatch } from './routes/matches.js';
import { settleLeg } from './markets.js';

/**
 * Règlement des paris contre les VRAIS résultats (remplace le tirage aléatoire
 * simulateSettleBet de l'ancien mock).
 *
 * Règle du combiné : une jambe perdante fait tomber tout le coupon ; sinon le
 * coupon gagne au produit des cotes des jambes gagnées. Une jambe « void »
 * (résultat indéterminable, ex. buteur inconnu) compte pour une cote de 1
 * (remboursée), sans faire perdre le coupon.
 */

const findBet = db.prepare('SELECT * FROM bets WHERE id = ?');
const legsOfBet = db.prepare('SELECT * FROM bet_legs WHERE bet_id = ?');
const setLegStatus = db.prepare('UPDATE bet_legs SET status = ? WHERE id = ?');

function recomputeBet(betId) {
  const bet = findBet.get(betId);
  if (!bet || bet.status !== 'pending') return;
  const legs = legsOfBet.all(betId);
  if (legs.some((l) => l.status === 'pending')) return; // pas encore tout réglé

  const now = new Date().toISOString();
  const lost = legs.some((l) => l.status === 'lost');

  db.exec('BEGIN');
  try {
    if (lost) {
      db.prepare("UPDATE bets SET status = 'lost', settled_at = ? WHERE id = ?").run(now, betId);
      db.prepare('UPDATE users SET bets_lost = bets_lost + 1 WHERE id = ?').run(bet.user_id);
    } else {
      // Cote effective : jambes gagnées (les void comptent pour 1 → remboursées).
      const eff = legs
        .filter((l) => l.status === 'won')
        .reduce((p, l) => p * l.odds, 1);
      const effOdds = Math.round(eff * 100) / 100;
      const payout = Math.floor(bet.stake * effOdds + 1e-9);
      db.prepare(
        "UPDATE bets SET status = 'won', total_odds = ?, potential_win = ?, settled_at = ? WHERE id = ?",
      ).run(effOdds, payout, now, betId);
      db.prepare(
        'UPDATE users SET balance = balance + ?, bets_won = bets_won + 1, total_winnings = total_winnings + ? WHERE id = ?',
      ).run(payout, payout - bet.stake, bet.user_id);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

/** Règle toutes les jambes en attente d'un match terminé, puis les coupons touchés. */
export function settleMatch(matchRow) {
  const match = toMatch(matchRow);
  if (match.status !== 'finished') return;
  const legs = db
    .prepare("SELECT * FROM bet_legs WHERE match_id = ? AND status = 'pending'")
    .all(match.id);
  const affected = new Set();
  for (const leg of legs) {
    setLegStatus.run(settleLeg(match, leg.market, leg.selection), leg.id);
    affected.add(leg.bet_id);
  }
  for (const betId of affected) recomputeBet(betId);
}

/** Balaye les matchs terminés non encore réglés. À appeler après chaque ingestion. */
export function settleFinishedMatches() {
  const rows = db.prepare("SELECT * FROM matches WHERE status = 'finished' AND settled = 0").all();
  for (const row of rows) {
    settleMatch(row);
    db.prepare('UPDATE matches SET settled = 1 WHERE id = ?').run(row.id);
  }
  if (rows.length) console.log(`[settle] ${rows.length} match(s) réglé(s).`);
}
