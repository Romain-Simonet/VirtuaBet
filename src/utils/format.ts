/** Formatage des montants, cotes et dates en français. */

export function formatVC(amount: number): string {
  return `${amount.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} VC`;
}

export function formatOdds(odds: number): string {
  return odds.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Probabilités implicites (en %) d'un marché 1X2, normalisées pour retirer la
 * marge bookmaker et sommer à 100 % — sert aux barres des cartes de match.
 */
export function impliedPct(odds: { home: number; draw: number; away: number }): {
  home: number;
  draw: number;
  away: number;
} {
  const h = 1 / odds.home;
  const d = 1 / odds.draw;
  const a = 1 / odds.away;
  const sum = h + d + a;
  return {
    home: Math.round((h / sum) * 100),
    draw: Math.round((d / sum) * 100),
    away: Math.round((a / sum) * 100),
  };
}

const kickoffFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatKickoff(iso: string): string {
  return kickoffFormatter.format(new Date(iso));
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}
