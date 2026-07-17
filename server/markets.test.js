import { describe, it, expect } from 'vitest';
import { resolveSelection, settleLeg, matchLabel } from './markets.js';

const baseMatch = {
  homeTeam: 'France',
  awayTeam: 'Espagne',
  markets: {
    result: { home: 2.1, draw: 3.4, away: 3.0 },
    doubleChance: { '1x': 1.3, '12': 1.5, x2: 1.6 },
    overUnder: { line: 2.5, over: 1.9, under: 1.9 },
    btts: { yes: 1.8, no: 1.9 },
  },
  players: [{ id: 'mbappe', name: 'K. Mbappé', side: 'home', scorerOdds: 2.4 }],
};

describe('resolveSelection', () => {
  it('résout la cote et le libellé du 1X2', () => {
    expect(resolveSelection(baseMatch, 'result', 'home')).toEqual({
      odds: 2.1,
      selectionLabel: 'Victoire France',
    });
    expect(resolveSelection(baseMatch, 'result', 'draw').selectionLabel).toBe('Match nul');
  });

  it('résout le buteur par son id', () => {
    expect(resolveSelection(baseMatch, 'scorer', 'mbappe')).toEqual({
      odds: 2.4,
      selectionLabel: 'K. Mbappé buteur',
    });
  });

  it('rejette un marché ou une sélection invalide', () => {
    expect(() => resolveSelection(baseMatch, 'inconnu', 'x')).toThrow();
    expect(() => resolveSelection(baseMatch, 'result', 'xxx')).toThrow();
    expect(() => resolveSelection(baseMatch, 'scorer', 'inconnu')).toThrow();
  });

  it('matchLabel', () => {
    expect(matchLabel(baseMatch)).toBe('France — Espagne');
  });
});

describe('settleLeg — règlement contre le résultat réel', () => {
  const withScore = (home, away, scorers) => ({ ...baseMatch, score: { home, away }, scorers });

  it('résultat 1X2', () => {
    const m = withScore(2, 1);
    expect(settleLeg(m, 'result', 'home')).toBe('won');
    expect(settleLeg(m, 'result', 'draw')).toBe('lost');
    expect(settleLeg(m, 'result', 'away')).toBe('lost');
    expect(settleLeg(withScore(1, 1), 'result', 'draw')).toBe('won');
  });

  it('double chance', () => {
    const m = withScore(2, 1); // victoire domicile
    expect(settleLeg(m, 'double_chance', '1x')).toBe('won');
    expect(settleLeg(m, 'double_chance', '12')).toBe('won');
    expect(settleLeg(m, 'double_chance', 'x2')).toBe('lost');
  });

  it('over/under 2.5', () => {
    expect(settleLeg(withScore(3, 1), 'over_under', 'over')).toBe('won');
    expect(settleLeg(withScore(3, 1), 'over_under', 'under')).toBe('lost');
    expect(settleLeg(withScore(1, 0), 'over_under', 'over')).toBe('lost');
    expect(settleLeg(withScore(1, 0), 'over_under', 'under')).toBe('won');
  });

  it('les deux équipes marquent', () => {
    expect(settleLeg(withScore(2, 1), 'btts', 'yes')).toBe('won');
    expect(settleLeg(withScore(2, 1), 'btts', 'no')).toBe('lost');
    expect(settleLeg(withScore(1, 0), 'btts', 'yes')).toBe('lost');
    expect(settleLeg(withScore(1, 0), 'btts', 'no')).toBe('won');
  });

  it('buteur : gagné si listé, perdu sinon', () => {
    const scorers = [{ playerId: 'mbappe', name: 'K. Mbappé', minute: 20 }];
    expect(settleLeg(withScore(2, 1, scorers), 'scorer', 'mbappe')).toBe('won');
    expect(settleLeg(withScore(2, 1, scorers), 'scorer', 'yamal')).toBe('lost');
  });

  it('buteur : remboursé (void) si les buteurs sont inconnus', () => {
    expect(settleLeg(withScore(2, 1, undefined), 'scorer', 'mbappe')).toBe('void');
  });

  it('void si le score est absent', () => {
    expect(settleLeg({ ...baseMatch }, 'result', 'home')).toBe('void');
  });
});
