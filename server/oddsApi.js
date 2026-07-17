import { norm } from './db.js';

/**
 * Client odds-api.io (OPTIONNEL) — récupère de vraies cotes 1X2 de bookmakers.
 * Activé uniquement si ODDS_API_KEY est défini. En cas d'échec ou d'absence de
 * correspondance, on retombe silencieusement sur les cotes générées.
 *
 * Schéma (doc officielle) :
 *   GET /v3/events?sport=football&apiKey=…  → [{ id, home, away, league:{name,slug}, date }]
 *   GET /v3/odds?eventId=…&apiKey=…         → { bookmakers: { <nom>: [{ name:"ML", odds:[{home,draw,away}] }] } }
 */

const BASE = 'https://api.odds-api.io/v3';
const KEY = process.env.ODDS_API_KEY?.trim();

export function hasOddsApiKey() {
  return Boolean(KEY);
}

async function getJson(path) {
  const sep = path.includes('?') ? '&' : '?';
  const res = await fetch(`${BASE}${path}${sep}apiKey=${encodeURIComponent(KEY)}`);
  if (!res.ok) throw new Error(`odds-api.io HTTP ${res.status}`);
  return res.json();
}

/** Liste les événements football à venir (fenêtre par défaut ~14 jours). */
export async function fetchFootballEvents() {
  const data = await getJson('/events?sport=football');
  return Array.isArray(data) ? data : (data.events ?? data.data ?? []);
}

/** Deux noms d'équipe désignent-ils la même équipe (tolérant aux variantes) ? */
function sameTeam(a, b) {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb || na.includes(nb) || nb.includes(na)) return true;
  return na.split(' ')[0] === nb.split(' ')[0]; // premier mot (Paris…, Lyon…)
}

/** Trouve l'événement odds-api correspondant à notre match (équipes + date ±2j). */
function matchEvent(match, events) {
  const kickoff = new Date(match.kickoff).getTime();
  return events.find((e) => {
    const teamsOk =
      (sameTeam(match.homeTeam, e.home) && sameTeam(match.awayTeam, e.away)) ||
      (sameTeam(match.homeTeam, e.away) && sameTeam(match.awayTeam, e.home));
    if (!teamsOk) return false;
    const dt = Math.abs(new Date(e.date).getTime() - kickoff);
    return dt <= 2 * 24 * 60 * 60 * 1000;
  });
}

/** Extrait la 1re cote 1X2 (marché « ML ») trouvée parmi les bookmakers. */
function extract1x2(oddsResponse) {
  const books = oddsResponse?.bookmakers ?? {};
  for (const markets of Object.values(books)) {
    const ml = (markets ?? []).find((m) => String(m.name).toUpperCase() === 'ML');
    const o = ml?.odds?.[0];
    if (o && o.home && o.draw && o.away) {
      const home = Number(o.home);
      const draw = Number(o.draw);
      const away = Number(o.away);
      if (home > 1 && draw > 1 && away > 1) return { home, draw, away };
    }
  }
  return null;
}

/**
 * Renvoie les vraies cotes 1X2 pour un match, ou null si indisponible.
 * @param events liste pré-chargée via fetchFootballEvents()
 */
export async function fetchResultOdds(match, events) {
  try {
    const event = matchEvent(match, events);
    if (!event) return null;
    const odds = await getJson(`/odds?eventId=${encodeURIComponent(event.id)}`);
    return extract1x2(odds);
  } catch (err) {
    console.error(`[odds-api] ${match.homeTeam}-${match.awayTeam} :`, err.message);
    return null;
  }
}
