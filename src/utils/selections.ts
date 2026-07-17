import type { Match, Player } from '../types';
import type { SlipSelection } from '../context/BetSlipContext';

/**
 * Construit les sélections de coupon à partir d'un match. Les libellés sont
 * alignés sur ceux du serveur (server/markets.js) → affichage cohérent.
 */

const label = (m: Match) => `${m.homeTeam} — ${m.awayTeam}`;

export function resultSelection(m: Match, sel: 'home' | 'draw' | 'away'): SlipSelection {
  const labels = {
    home: `Victoire ${m.homeTeam}`,
    draw: 'Match nul',
    away: `Victoire ${m.awayTeam}`,
  };
  return {
    matchId: m.id,
    matchLabel: label(m),
    market: 'result',
    selection: sel,
    selectionLabel: labels[sel],
    odds: m.odds[sel],
  };
}

export function doubleChanceSelection(m: Match, sel: '1x' | '12' | 'x2'): SlipSelection {
  const labels = {
    '1x': `${m.homeTeam} ou nul`,
    '12': `${m.homeTeam} ou ${m.awayTeam}`,
    x2: `Nul ou ${m.awayTeam}`,
  };
  return {
    matchId: m.id,
    matchLabel: label(m),
    market: 'double_chance',
    selection: sel,
    selectionLabel: labels[sel],
    odds: m.markets!.doubleChance[sel],
  };
}

export function overUnderSelection(m: Match, sel: 'over' | 'under'): SlipSelection {
  const line = m.markets!.overUnder.line;
  return {
    matchId: m.id,
    matchLabel: label(m),
    market: 'over_under',
    selection: sel,
    selectionLabel: sel === 'over' ? `Plus de ${line} buts` : `Moins de ${line} buts`,
    odds: m.markets!.overUnder[sel],
  };
}

export function bttsSelection(m: Match, sel: 'yes' | 'no'): SlipSelection {
  return {
    matchId: m.id,
    matchLabel: label(m),
    market: 'btts',
    selection: sel,
    selectionLabel: sel === 'yes' ? 'Les deux équipes marquent' : 'Une équipe ne marque pas',
    odds: m.markets!.btts[sel],
  };
}

export function scorerSelection(m: Match, player: Player): SlipSelection {
  return {
    matchId: m.id,
    matchLabel: label(m),
    market: 'scorer',
    selection: player.id,
    selectionLabel: `${player.name} buteur`,
    odds: player.scorerOdds,
  };
}
