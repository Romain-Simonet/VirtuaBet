import { ratingFor } from './odds.js';

/**
 * Client football-data.org (tier gratuit : 10 appels/min, header X-Auth-Token).
 * Fournit calendrier, résultats et scores. NB : le tier gratuit ne donne pas les
 * buteurs par match (events payants) → pas de marché « buteur » sur ces matchs.
 */

const BASE = 'https://api.football-data.org/v4';
const TOKEN = process.env.FOOTBALL_DATA_TOKEN?.trim();

/** Codes des compétitions suivies (Ligue 1). */
export const COMPETITIONS = [{ code: 'FL1', name: 'Ligue 1' }];

export function hasFootballDataToken() {
  return Boolean(TOKEN);
}

function mapStatus(fd) {
  if (fd === 'FINISHED' || fd === 'AWARDED') return 'finished';
  if (fd === 'IN_PLAY' || fd === 'PAUSED') return 'live';
  return 'scheduled';
}

/** Appelle l'API football-data pour une compétition et renvoie ses matchs mappés. */
export async function fetchCompetitionMatches({ code, name }) {
  const res = await fetch(`${BASE}/competitions/${code}/matches`, {
    headers: { 'X-Auth-Token': TOKEN },
  });
  if (!res.ok) {
    throw new Error(`football-data ${code}: HTTP ${res.status}`);
  }
  const data = await res.json();
  return (data.matches ?? []).map((m) => {
    const homeTeam = m.homeTeam?.shortName || m.homeTeam?.name || 'Domicile';
    const awayTeam = m.awayTeam?.shortName || m.awayTeam?.name || 'Extérieur';
    const status = mapStatus(m.status);
    const full = m.score?.fullTime ?? {};
    return {
      id: `fd-${m.id}`,
      competition: name,
      competitionCode: code,
      matchday: m.matchday ?? 0,
      stage: m.stage ? String(m.stage).replaceAll('_', ' ') : undefined,
      homeTeam,
      awayTeam,
      homeCrest: m.homeTeam?.crest ?? null,
      awayCrest: m.awayTeam?.crest ?? null,
      homeRating: ratingFor(homeTeam),
      awayRating: ratingFor(awayTeam),
      kickoff: m.utcDate,
      status,
      score:
        status === 'finished' && full.home != null
          ? { home: full.home, away: full.away }
          : undefined,
      // Tier gratuit : pas d'events → pas de candidats buteur pour les matchs live.
      players: [],
      scorers: undefined,
    };
  });
}

/** Récupère les matchs de toutes les compétitions suivies (séquentiel = respect du quota). */
export async function fetchAllMatches() {
  const all = [];
  for (const comp of COMPETITIONS) {
    try {
      const matches = await fetchCompetitionMatches(comp);
      all.push(...matches);
    } catch (err) {
      console.error(`[football-data] ${comp.code} indisponible :`, err.message);
    }
  }
  return all;
}
