import { describe, it, expect } from 'vitest';
import { computeOdds, ratingFor } from './odds.js';

describe('générateur de cotes', () => {
  const players = [
    { id: 'h1', side: 'home' },
    { id: 'h2', side: 'home' },
    { id: 'a1', side: 'away' },
  ];

  it('produit des cotes 1X2 toutes > 1', () => {
    const { markets } = computeOdds({ homeRating: 1800, awayRating: 1800, players });
    for (const o of Object.values(markets.result)) expect(o).toBeGreaterThan(1);
  });

  it('applique une marge bookmaker (somme des probas implicites > 1)', () => {
    const { markets } = computeOdds({ homeRating: 1850, awayRating: 1750, players });
    const r = markets.result;
    const overround = 1 / r.home + 1 / r.draw + 1 / r.away;
    expect(overround).toBeGreaterThan(1.03);
    expect(overround).toBeLessThan(1.12);
  });

  it('donne une cote plus basse au favori', () => {
    const { markets } = computeOdds({ homeRating: 2000, awayRating: 1600, players });
    expect(markets.result.home).toBeLessThan(markets.result.away);
  });

  it("l'avantage du terrain baisse la cote domicile (hors terrain neutre)", () => {
    const home = computeOdds({ homeRating: 1800, awayRating: 1800, neutral: false, players });
    const neutral = computeOdds({ homeRating: 1800, awayRating: 1800, neutral: true, players });
    expect(home.markets.result.home).toBeLessThan(neutral.markets.result.home);
  });

  it('génère des cotes buteur cohérentes (> 1, buteur mieux classé plus probable)', () => {
    const { playerOdds } = computeOdds({ homeRating: 1900, awayRating: 1700, players });
    expect(playerOdds.h1).toBeGreaterThan(1);
    expect(playerOdds.h1).toBeLessThan(playerOdds.h2); // 1er buteur plus probable → cote plus basse
  });

  it('couvre tous les marchés attendus', () => {
    const { markets } = computeOdds({ homeRating: 1800, awayRating: 1800, players });
    expect(markets).toHaveProperty('result');
    expect(markets).toHaveProperty('doubleChance');
    expect(markets).toHaveProperty('overUnder');
    expect(markets).toHaveProperty('btts');
    expect(markets.overUnder.line).toBe(2.5);
  });

  it('ratingFor renvoie une valeur par défaut pour une équipe inconnue', () => {
    expect(ratingFor('Équipe Inconnue FC')).toBe(1750);
    expect(ratingFor('France')).toBeGreaterThan(1750);
  });
});

describe('cote de combiné', () => {
  it('la cote totale est le produit des cotes des jambes', () => {
    const legs = [1.85, 3.01, 2.4];
    const total = Math.round(legs.reduce((p, o) => p * o, 1) * 100) / 100;
    expect(total).toBeCloseTo(13.36, 2);
  });
});
