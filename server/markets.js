import { HttpError } from './util.js';

/**
 * Logique des marchés de paris, centralisée : la MÊME fonction sert à résoudre
 * la cote/le libellé au moment de parier ET à régler le pari après le match.
 * Impossible que « poser » et « régler » divergent.
 *
 * `match` est un objet Match déjà parsé (voir routes/matches.js → toMatch).
 */

const MARKETS = new Set(['result', 'double_chance', 'over_under', 'btts', 'scorer']);

export function matchLabel(match) {
  return `${match.homeTeam} — ${match.awayTeam}`;
}

/**
 * Groupe de corrélation : deux marchés du même groupe portent sur le même
 * événement et ne se combinent pas (résultat ⊂ double chance). Un seul choix
 * par groupe et par match. Doit rester aligné avec src/utils/markets.ts.
 */
export function marketGroup(market) {
  if (market === 'result' || market === 'double_chance') return 'outcome';
  return market;
}

/** Résout { odds, selectionLabel } d'une sélection, ou lève une erreur 400. */
export function resolveSelection(match, market, selection) {
  if (!MARKETS.has(market)) throw new HttpError('Marché inconnu.');
  const m = match.markets ?? {};

  switch (market) {
    case 'result': {
      const labels = {
        home: `Victoire ${match.homeTeam}`,
        draw: 'Match nul',
        away: `Victoire ${match.awayTeam}`,
      };
      if (!labels[selection]) throw new HttpError('Sélection invalide.');
      return { odds: m.result?.[selection], selectionLabel: labels[selection] };
    }
    case 'double_chance': {
      const labels = {
        '1x': `${match.homeTeam} ou nul`,
        '12': `${match.homeTeam} ou ${match.awayTeam}`,
        x2: `Nul ou ${match.awayTeam}`,
      };
      if (!labels[selection]) throw new HttpError('Sélection invalide.');
      return { odds: m.doubleChance?.[selection], selectionLabel: labels[selection] };
    }
    case 'over_under': {
      const line = m.overUnder?.line ?? 2.5;
      const labels = {
        over: `Plus de ${line} buts`,
        under: `Moins de ${line} buts`,
      };
      if (!labels[selection]) throw new HttpError('Sélection invalide.');
      return { odds: m.overUnder?.[selection], selectionLabel: labels[selection] };
    }
    case 'btts': {
      const labels = {
        yes: 'Les deux équipes marquent',
        no: 'Une équipe ne marque pas',
      };
      if (!labels[selection]) throw new HttpError('Sélection invalide.');
      return { odds: m.btts?.[selection], selectionLabel: labels[selection] };
    }
    case 'scorer': {
      const player = (match.players ?? []).find((p) => p.id === selection);
      if (!player) throw new HttpError('Joueur introuvable pour ce match.');
      return { odds: player.scorerOdds, selectionLabel: `${player.name} buteur` };
    }
    default:
      throw new HttpError('Marché inconnu.');
  }
}

/**
 * Règle une jambe contre le résultat réel d'un match terminé.
 * @returns 'won' | 'lost' | 'void' (void = remboursée, résultat indéterminable)
 */
export function settleLeg(match, market, selection) {
  const score = match.score;
  if (!score || score.home == null) return 'void';
  const { home, away } = score;
  const outcome = home > away ? 'home' : home < away ? 'away' : 'draw';
  const total = home + away;
  const won = (v) => (v ? 'won' : 'lost');

  switch (market) {
    case 'result':
      return won(selection === outcome);
    case 'double_chance':
      if (selection === '1x') return won(outcome !== 'away');
      if (selection === '12') return won(outcome !== 'draw');
      if (selection === 'x2') return won(outcome !== 'home');
      return 'lost';
    case 'over_under': {
      const line = match.markets?.overUnder?.line ?? 2.5;
      return won(selection === 'over' ? total > line : total < line);
    }
    case 'btts': {
      const both = home > 0 && away > 0;
      return won(selection === 'yes' ? both : !both);
    }
    case 'scorer': {
      // Buteurs inconnus (ex. tier gratuit football-data) → remboursement.
      if (!Array.isArray(match.scorers)) return 'void';
      return won(match.scorers.some((s) => s.playerId === selection));
    }
    default:
      return 'void';
  }
}
