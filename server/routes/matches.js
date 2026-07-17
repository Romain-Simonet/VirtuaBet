import { Router } from 'express';
import { db } from '../db.js';
import { requireSession } from '../auth.js';
import { ah, HttpError } from '../util.js';
import { settleFinishedMatches } from '../settle.js';

export const matchesRouter = Router();

/** Ligne SQL → objet Match consommé par le front. */
export function toMatch(row) {
  const odds = JSON.parse(row.odds_json || '{}');
  return {
    id: row.id,
    competition: row.competition,
    competitionCode: row.competition_code,
    matchday: row.matchday,
    homeTeam: row.home_team,
    awayTeam: row.away_team,
    homeCrest: row.home_crest,
    awayCrest: row.away_crest,
    kickoff: row.kickoff,
    image: '',
    status: row.status,
    odds: odds.result ?? { home: 0, draw: 0, away: 0 },
    markets: odds,
    players: JSON.parse(row.players_json || '[]'),
    score:
      row.score_home != null ? { home: row.score_home, away: row.score_away } : undefined,
    scorers: row.scorers_json ? JSON.parse(row.scorers_json) : undefined,
  };
}

matchesRouter.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM matches ORDER BY kickoff ASC').all();
  res.json(rows.map(toMatch));
});

matchesRouter.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM matches WHERE id = ?').get(req.params.id);
  if (!row) {
    res.status(404).json({ message: 'Match introuvable.' });
    return;
  }
  res.json(toMatch(row));
});

/**
 * Endpoint de DÉMO (désactivé par défaut) : clôture un match avec un résultat
 * choisi et règle les paris. Utile en soutenance pour montrer le règlement sans
 * attendre un vrai match. Activez avec ALLOW_DEV_SETTLE=1 dans server/.env.
 * Body : { scoreHome, scoreAway, scorers?: [{ playerId, name, minute }] }
 */
matchesRouter.post(
  '/:id/finish',
  requireSession,
  ah((req, res) => {
    if (process.env.ALLOW_DEV_SETTLE !== '1') {
      throw new HttpError('Endpoint de démo désactivé.', 403);
    }
    const row = db.prepare('SELECT * FROM matches WHERE id = ?').get(req.params.id);
    if (!row) throw new HttpError('Match introuvable.', 404);

    const scoreHome = Math.max(0, Math.floor(Number(req.body?.scoreHome)) || 0);
    const scoreAway = Math.max(0, Math.floor(Number(req.body?.scoreAway)) || 0);
    const scorers = Array.isArray(req.body?.scorers) ? req.body.scorers : [];

    db.prepare(
      `UPDATE matches SET status = 'finished', score_home = ?, score_away = ?,
       scorers_json = ?, settled = 0, updated_at = ? WHERE id = ?`,
    ).run(scoreHome, scoreAway, JSON.stringify(scorers), new Date().toISOString(), row.id);

    settleFinishedMatches();
    res.json(toMatch(db.prepare('SELECT * FROM matches WHERE id = ?').get(row.id)));
  }),
);
