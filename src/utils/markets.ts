import type { MarketKey } from '../types';

/**
 * Groupe de corrélation d'un marché. Deux marchés du même groupe portent sur le
 * même événement et ne peuvent PAS être combinés sur un même match (ex. résultat
 * « Le Mans vainqueur » et double chance « Le Mans ou nul » : le premier est
 * inclus dans le second). Un seul choix par groupe et par match.
 *
 * Doit rester aligné avec server/markets.js → marketGroup().
 */
export function marketGroup(market: MarketKey): string {
  if (market === 'result' || market === 'double_chance') return 'outcome';
  return market; // over_under, btts, scorer : chacun son groupe indépendant
}
