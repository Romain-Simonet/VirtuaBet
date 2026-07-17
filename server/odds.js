/**
 * Générateur de cotes maison (repli fiable quand aucune API de cotes n'est
 * branchée, et base de calcul pour les buteurs que les APIs gratuites ne
 * donnent pas).
 *
 * Modèle : la force des équipes (échelle Elo) donne un nombre de buts attendu
 * par équipe (xG), dont on tire, via une loi de Poisson, les probabilités de
 * chaque marché. On applique ensuite une marge bookmaker pour obtenir les cotes.
 */

const MARGIN = Number(process.env.ODDS_MARGIN ?? 0.07); // marge bookmaker (7 %)
const HOME_ADVANTAGE = 55; // points Elo bonus à domicile
const BASE_TOTAL_GOALS = 2.7; // total de buts moyen d'un match
const SUPREMACY_DIVISOR = 170; // + grand = écarts de cotes plus doux
const MAX_SUPREMACY = 1.9; // plafonne l'écart de buts attendu
const OU_LINE = 2.5;

/** Forces par défaut pour les équipes venues de l'API (par nom), sinon 1750. */
const RATINGS = {
  // Sélections
  France: 2010, Espagne: 1985, Argentine: 2000, Angleterre: 1960, Brésil: 1990,
  Portugal: 1950, 'Pays-Bas': 1930, Belgique: 1930, Allemagne: 1940, Italie: 1910,
  Croatie: 1880, Norvège: 1880, Uruguay: 1875, Maroc: 1860, 'États-Unis': 1780,
  Mexique: 1790, Japon: 1800, Sénégal: 1810, Suisse: 1820, Danemark: 1830,
  // Ligue 1 (noms courts renvoyés par football-data)
  'Paris SG': 1900, PSG: 1900, Monaco: 1780, Marseille: 1770, Lille: 1720,
  'Olympique Lyon': 1740, Lyon: 1740, 'RC Lens': 1700, Lens: 1700, Nice: 1710,
  'Stade Rennais': 1690, Rennes: 1690, Strasbourg: 1650, Nantes: 1610,
  Brest: 1640, Toulouse: 1630, Reims: 1620, Auxerre: 1590, 'Angers SCO': 1580,
  Angers: 1580, 'Le Havre': 1585, Lorient: 1600, 'Paris FC': 1600,
  'Le Mans': 1560, Troyes: 1560, Metz: 1570,
};

export function ratingFor(teamName) {
  return RATINGS[teamName] ?? 1750;
}

function poissonPmf(k, lambda) {
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return (Math.exp(-lambda) * lambda ** k) / f;
}

/** Vecteur [P(0 but), …, P(MAX buts)] pour une équipe d'xG donné. */
function goalDist(lambda, max = 8) {
  const out = [];
  for (let k = 0; k <= max; k++) out.push(poissonPmf(k, lambda));
  return out;
}

/** Cote depuis une probabilité, marge appliquée, bornée. */
function price(prob, margin = MARGIN) {
  if (prob <= 0) return 51;
  const odds = 1 / prob / (1 + margin);
  return Math.min(51, Math.max(1.01, Math.round(odds * 100) / 100));
}

/**
 * Calcule tous les marchés + les cotes buteur à partir des forces d'équipe.
 * @returns { markets, playerOdds: Map<playerId, odds> }
 */
export function computeOdds({ homeRating, awayRating, neutral = false, players = [] }) {
  const hfa = neutral ? 0 : HOME_ADVANTAGE;
  const diff = homeRating + hfa - awayRating;
  const raw = diff / SUPREMACY_DIVISOR;
  const supremacy = Math.max(-MAX_SUPREMACY, Math.min(MAX_SUPREMACY, raw)); // écart de buts attendu
  const homeXG = Math.max(0.25, (BASE_TOTAL_GOALS + supremacy) / 2);
  const awayXG = Math.max(0.25, (BASE_TOTAL_GOALS - supremacy) / 2);

  const home = goalDist(homeXG);
  const away = goalDist(awayXG);

  // 1X2 par convolution des deux distributions de buts.
  let p1 = 0;
  let pX = 0;
  let p2 = 0;
  for (let h = 0; h < home.length; h++) {
    for (let a = 0; a < away.length; a++) {
      const p = home[h] * away[a];
      if (h > a) p1 += p;
      else if (h === a) pX += p;
      else p2 += p;
    }
  }

  // Over/Under : total de buts suit Poisson(homeXG + awayXG).
  const totalDist = goalDist(homeXG + awayXG, 12);
  let pUnder = 0;
  for (let k = 0; k <= Math.floor(OU_LINE); k++) pUnder += totalDist[k];
  const pOver = 1 - pUnder;

  // BTTS : les deux marquent au moins un but (indépendance).
  const pBttsYes = (1 - home[0]) * (1 - away[0]);

  const markets = {
    result: { home: price(p1), draw: price(pX), away: price(p2) },
    doubleChance: {
      '1x': price(p1 + pX),
      '12': price(p1 + p2),
      x2: price(pX + p2),
    },
    overUnder: { line: OU_LINE, over: price(pOver), under: price(pUnder) },
    btts: { yes: price(pBttsYes), no: price(1 - pBttsYes) },
  };

  // Buteur (anytime) : part de l'xG de l'équipe selon le rang du candidat.
  const shares = [0.34, 0.27, 0.2, 0.14, 0.1, 0.08];
  const bySide = { home: 0, away: 0 };
  const playerOdds = {};
  for (const player of players) {
    const teamXG = player.side === 'home' ? homeXG : awayXG;
    const rank = bySide[player.side]++;
    const share = shares[Math.min(rank, shares.length - 1)];
    const lambda = teamXG * share;
    const pScore = 1 - Math.exp(-lambda); // P(au moins un but)
    playerOdds[player.id] = price(pScore);
  }

  return { markets, playerOdds, homeXG, awayXG };
}

/** Attache cotes + cotes buteur à un objet match interne (mutation + retour). */
export function attachOdds(match) {
  const { markets, playerOdds } = computeOdds({
    homeRating: match.homeRating ?? ratingFor(match.homeTeam),
    awayRating: match.awayRating ?? ratingFor(match.awayTeam),
    neutral: match.competitionCode === 'WC', // CDM = terrain neutre
    players: match.players ?? [],
  });
  match.markets = markets;
  match.players = (match.players ?? []).map((p) => ({
    ...p,
    scorerOdds: playerOdds[p.id] ?? 5.0,
  }));
  return match;
}
