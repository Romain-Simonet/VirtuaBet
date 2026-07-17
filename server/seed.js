/**
 * Seed de vrais matchs de Ligue 1 (repli quand aucune clé football-data n'est
 * configurée). Les dates sont relatives au démarrage → les matchs « à venir » le
 * restent. Quelques matchs terminés (score + buteurs réels) permettent de
 * démontrer le règlement des paris et des combinés.
 *
 * Les joueurs (buteurs) sont attachés à l'ingestion depuis server/rosters.js,
 * comme pour les matchs venus de l'API : une seule source d'effectifs.
 */

const DAY = 24 * 60 * 60 * 1000;

/** Coup d'envoi à J+`days`, `hour`h`min`, relatif au démarrage. */
function kickoff(days, hour, min = 0) {
  const d = new Date(Date.now() + days * DAY);
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
}

const L1 = { competition: 'Ligue 1', competitionCode: 'FL1', matchday: 2 };

export function buildSeedMatches() {
  return [
    // ── À venir ──────────────────────────────────────────────────────────────
    { id: 'seed-l1-psg-om', ...L1, homeTeam: 'Paris SG', awayTeam: 'Marseille', kickoff: kickoff(2, 21, 0), status: 'scheduled' },
    { id: 'seed-l1-ol-asm', ...L1, homeTeam: 'Lyon', awayTeam: 'Monaco', kickoff: kickoff(3, 17, 0), status: 'scheduled' },
    { id: 'seed-l1-losc-rcl', ...L1, homeTeam: 'Lille', awayTeam: 'Lens', kickoff: kickoff(3, 20, 45), status: 'scheduled' },
    { id: 'seed-l1-ogcn-srfc', ...L1, homeTeam: 'Nice', awayTeam: 'Rennes', kickoff: kickoff(4, 15, 0), status: 'scheduled' },
    { id: 'seed-l1-rcsa-fcn', ...L1, homeTeam: 'Strasbourg', awayTeam: 'Nantes', kickoff: kickoff(5, 17, 5), status: 'scheduled' },
    { id: 'seed-l1-sb29-tfc', ...L1, homeTeam: 'Brest', awayTeam: 'Toulouse', kickoff: kickoff(6, 19, 0), status: 'scheduled' },

    // ── Terminés (pour démontrer le règlement) ──────────────────────────────
    {
      id: 'seed-l1-aja-sco',
      ...L1,
      matchday: 1,
      homeTeam: 'Auxerre',
      awayTeam: 'Angers',
      kickoff: kickoff(-1, 19, 0),
      status: 'finished',
      score: { home: 2, away: 1 },
      scorers: [
        { playerId: 'aja-sinayoko', name: 'L. Sinayoko', minute: 23 },
        { playerId: 'sco-diony', name: 'L. Diony', minute: 58 },
        { playerId: 'aja-danois', name: 'G. Danois', minute: 71 },
      ],
    },
    {
      id: 'seed-l1-rcl-fcm',
      ...L1,
      matchday: 1,
      homeTeam: 'Lens',
      awayTeam: 'Metz',
      kickoff: kickoff(-2, 15, 0),
      status: 'finished',
      score: { home: 3, away: 0 },
      scorers: [
        { playerId: 'rcl-said', name: 'W. Saïd', minute: 12 },
        { playerId: 'rcl-nzola', name: 'M. Nzola', minute: 40 },
        { playerId: 'rcl-thomasson', name: 'A. Thomasson', minute: 66 },
      ],
    },
  ];
}
