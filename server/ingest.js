import { db } from './db.js';
import { attachOdds } from './odds.js';
import { attachScorerCandidates } from './rosters.js';
import { buildSeedMatches } from './seed.js';
import { buildWorldCupDemo } from './seed-wc.js';
import { fetchAllMatches, hasFootballDataToken } from './football.js';
import { fetchFootballEvents, fetchResultOdds, hasOddsApiKey } from './oddsApi.js';
import { settleFinishedMatches } from './settle.js';

/**
 * Alimente la table `matches`.
 *  - Avec une clé football-data : ingestion live (rafraîchie périodiquement).
 *  - Sans clé : seed de vrais matchs à venir (démo jamais vide).
 * Les cotes sont figées à l'insertion (elles ne « sautent » pas entre deux
 * rafraîchissements) ; on ne met à jour ensuite que statut / score / buteurs.
 */

const REFRESH_MS = 10 * 60 * 1000; // 10 min

const findMatch = db.prepare('SELECT id, odds_json FROM matches WHERE id = ?');

const insertMatch = db.prepare(`
  INSERT INTO matches (
    id, competition, competition_code, matchday, home_team, away_team,
    home_crest, away_crest, kickoff, status, score_home, score_away,
    odds_json, players_json, scorers_json, is_demo, demo_result_json, updated_at
  ) VALUES (
    @id, @competition, @competition_code, @matchday, @home_team, @away_team,
    @home_crest, @away_crest, @kickoff, @status, @score_home, @score_away,
    @odds_json, @players_json, @scorers_json, @is_demo, @demo_result_json, @updated_at
  )
`);

const updateMatch = db.prepare(`
  UPDATE matches SET
    status = @status, score_home = @score_home, score_away = @score_away,
    scorers_json = @scorers_json, kickoff = @kickoff, updated_at = @updated_at
  WHERE id = @id
`);

async function upsertMatch(match, events) {
  const existing = findMatch.get(match.id);
  const now = new Date().toISOString();
  const base = {
    id: match.id,
    status: match.status,
    score_home: match.score?.home ?? null,
    score_away: match.score?.away ?? null,
    scorers_json: match.scorers ? JSON.stringify(match.scorers) : null,
    kickoff: match.kickoff,
    updated_at: now,
  };

  if (existing) {
    // Les matchs de démo sont statiques : ne jamais les écraser depuis l'ingestion
    // (sinon le rafraîchissement annulerait une simulation en cours).
    if (!match.isDemo) updateMatch.run(base);
    return;
  }

  // Nouvelle entrée : buteurs (effectifs) puis cotes (générateur = socle garanti).
  attachScorerCandidates(match);
  attachOdds(match);
  // Overlay optionnel : vraies cotes 1X2 de bookmakers si une clé est configurée.
  if (events && match.status === 'scheduled') {
    const real = await fetchResultOdds(match, events);
    if (real) match.markets.result = real;
  }
  insertMatch.run({
    ...base,
    competition: match.competition,
    competition_code: match.competitionCode,
    matchday: match.matchday ?? 0,
    home_team: match.homeTeam,
    away_team: match.awayTeam,
    home_crest: match.homeCrest ?? null,
    away_crest: match.awayCrest ?? null,
    odds_json: JSON.stringify(match.markets ?? {}),
    players_json: JSON.stringify(match.players ?? []),
    is_demo: match.isDemo ? 1 : 0,
    demo_result_json: match.demoResult ? JSON.stringify(match.demoResult) : null,
  });
}

const UPCOMING_LIMIT = Number(process.env.UPCOMING_LIMIT ?? 20);
const FINISHED_WINDOW_MS = 10 * 24 * 60 * 60 * 1000; // matchs terminés des 10 derniers jours

// Créneaux type d'une journée de Ligue 1 (jour relatif au samedi, heure, minute).
const L1_SLOTS = [
  [-1, 20, 45], // vendredi soir
  [0, 17, 0], // samedi après-midi
  [0, 21, 5], // samedi soir
  [1, 15, 0], // dimanche 15h (×3)
  [1, 15, 0],
  [1, 15, 0],
  [1, 17, 15], // dimanche 17h15
  [0, 15, 0], // samedi 15h
  [1, 20, 45], // dimanche soir (multiplex)
];

/**
 * Avant le calendrier TV, l'API met tous les matchs d'une journée à la même
 * heure provisoire. On les étale alors sur des créneaux réalistes. On ne touche
 * QUE les groupes dont tous les coups d'envoi sont identiques (donc provisoires).
 */
function spreadPlaceholderKickoffs(matches) {
  const groups = new Map();
  for (const m of matches) {
    const key = `${m.competitionCode}:${m.matchday}`;
    let arr = groups.get(key);
    if (!arr) groups.set(key, (arr = []));
    arr.push(m);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    if (new Set(group.map((m) => m.kickoff)).size !== 1) continue; // horaires déjà variés → on ne touche pas
    group.sort((a, b) => a.id.localeCompare(b.id)); // ordre stable
    group.forEach((m, i) => {
      const [dayOffset, hour, min] = L1_SLOTS[i % L1_SLOTS.length];
      const d = new Date(m.kickoff);
      d.setDate(d.getDate() + dayOffset);
      d.setHours(hour, min, 0, 0);
      m.kickoff = d.toISOString();
    });
  }
  return matches;
}

/**
 * L'API renvoie toute la saison (300+ matchs). On ne garde que le pertinent :
 * les matchs terminés récents (pour l'historique/règlement) + les prochains.
 */
function selectRelevant(all) {
  const now = Date.now();
  const finished = all.filter(
    (m) => m.status === 'finished' && new Date(m.kickoff).getTime() >= now - FINISHED_WINDOW_MS,
  );
  const upcoming = all
    .filter((m) => m.status !== 'finished')
    .sort((a, b) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime())
    .slice(0, UPCOMING_LIMIT);
  return [...finished, ...upcoming];
}

async function runIngestion() {
  let matches;
  if (hasFootballDataToken()) {
    const all = spreadPlaceholderKickoffs(await fetchAllMatches());
    matches = selectRelevant(all);
    // Filet de sécurité : si l'API ne renvoie rien, on garde une démo vivante.
    if (matches.length === 0) matches = buildSeedMatches();
  } else {
    matches = buildSeedMatches();
  }

  // Toujours ajouter les matchs de démonstration CDM 2026 (simulation soutenance).
  matches = [...buildWorldCupDemo(), ...matches];

  // Pré-charge une seule fois les événements odds-api (si clé configurée).
  let events = null;
  if (hasOddsApiKey()) {
    try {
      events = await fetchFootballEvents();
    } catch (err) {
      console.error('[odds-api] liste des événements indisponible :', err.message);
    }
  }

  for (const match of matches) await upsertMatch(match, events);
  settleFinishedMatches(); // règle les paris des matchs devenus « finished »
  const count = db.prepare('SELECT COUNT(*) AS n FROM matches').get().n;
  const source = hasFootballDataToken() ? 'football-data' : 'seed';
  const oddsSrc = events ? 'odds-api + générateur' : 'générateur';
  console.log(`[ingest] ${matches.length} matchs traités (${source}, cotes: ${oddsSrc}), ${count} en base.`);
}

export function startIngestion() {
  runIngestion().catch((err) => console.error('[ingest] échec initial :', err));
  if (hasFootballDataToken()) {
    setInterval(() => {
      runIngestion().catch((err) => console.error('[ingest] échec périodique :', err));
    }, REFRESH_MS).unref();
  }
}
