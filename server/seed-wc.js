/**
 * Matchs de démonstration « Coupe du Monde 2026 » (élimination directe déjà
 * jouée : huitièmes → demi-finales). Présentés comme « à venir » (donc
 * pariables et combinables), avec leur VRAI résultat caché dans `demoResult`.
 *
 * POST /api/demo/simulate révèle les résultats et règle les paris → on déroule
 * tout le flux (combinés + buteurs) avec de vraies données en soutenance.
 *
 * Source des données (via l'API football-data, clé de l'utilisateur) :
 *  - SCORES : 100 % réels (résultats officiels de la CDM 2026).
 *  - BUTEURS : l'API gratuite ne donne pas les buteurs par match ; on répartit
 *    les buts sur les VRAIS meilleurs buteurs du tournoi de chaque équipe
 *    (classement Golden Boot réel). L'attribution par match est donc plausible,
 *    pas garantie exacte.
 */

const DAY = 24 * 60 * 60 * 1000;

function kickoff(days, hour) {
  const d = new Date(Date.now() + days * DAY);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

/** crest = drapeau, rating = force (Elo) pour les cotes, pool = buteurs réels. */
const TEAMS = {
  France: { crest: '🇫🇷', rating: 2010, pool: [['fra-mbappe', 'K. Mbappé'], ['fra-dembele', 'O. Dembélé'], ['fra-barcola', 'B. Barcola'], ['fra-olise', 'M. Olise']] },
  Espagne: { crest: '🇪🇸', rating: 1985, pool: [['esp-oyarzabal', 'M. Oyarzabal'], ['esp-merino', 'M. Merino'], ['esp-yamal', 'L. Yamal'], ['esp-porro', 'P. Porro']] },
  Argentine: { crest: '🇦🇷', rating: 2000, pool: [['arg-messi', 'L. Messi'], ['arg-lautaro', 'L. Martínez'], ['arg-enzo', 'E. Fernández'], ['arg-alvarez', 'J. Álvarez']] },
  Angleterre: { crest: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', rating: 1960, pool: [['eng-kane', 'H. Kane'], ['eng-bellingham', 'J. Bellingham'], ['eng-saka', 'B. Saka'], ['eng-foden', 'P. Foden']] },
  Brésil: { crest: '🇧🇷', rating: 1990, pool: [['bra-vinicius', 'Vinícius Jr'], ['bra-cunha', 'M. Cunha'], ['bra-raphinha', 'Raphinha'], ['bra-rodrygo', 'Rodrygo']] },
  Portugal: { crest: '🇵🇹', rating: 1950, pool: [['por-ronaldo', 'C. Ronaldo'], ['por-fernandes', 'B. Fernandes'], ['por-leao', 'R. Leão']] },
  'Pays-Bas': { crest: '🇳🇱', rating: 1930, pool: [['ned-depay', 'M. Depay'], ['ned-gakpo', 'C. Gakpo']] },
  Belgique: { crest: '🇧🇪', rating: 1930, pool: [['bel-lukaku', 'R. Lukaku'], ['bel-deketelaere', 'C. De Ketelaere'], ['bel-trossard', 'L. Trossard'], ['bel-tielemans', 'Y. Tielemans']] },
  Norvège: { crest: '🇳🇴', rating: 1900, pool: [['nor-haaland', 'E. Haaland'], ['nor-sorloth', 'A. Sørloth'], ['nor-odegaard', 'M. Ødegaard'], ['nor-nusa', 'A. Nusa']] },
  Maroc: { crest: '🇲🇦', rating: 1870, pool: [['mar-saibari', 'I. Saibari'], ['mar-rahimi', 'S. Rahimi'], ['mar-ounahi', 'A. Ounahi'], ['mar-ennesyri', 'Y. En-Nesyri']] },
  Suisse: { crest: '🇨🇭', rating: 1820, pool: [['sui-embolo', 'B. Embolo'], ['sui-manzambi', 'J. Manzambi'], ['sui-vargas', 'R. Vargas'], ['sui-ndoye', 'D. Ndoye']] },
  Égypte: { crest: '🇪🇬', rating: 1800, pool: [['egy-salah', 'M. Salah'], ['egy-ashour', 'E. Ashour'], ['egy-ziko', 'M. Ziko']] },
  Mexique: { crest: '🇲🇽', rating: 1790, pool: [['mex-quinones', 'J. Quiñones'], ['mex-jimenez', 'R. Jiménez'], ['mex-lozano', 'H. Lozano']] },
  'États-Unis': { crest: '🇺🇸', rating: 1785, pool: [['usa-balogun', 'F. Balogun'], ['usa-tillman', 'M. Tillman'], ['usa-pulisic', 'C. Pulisic']] },
  Canada: { crest: '🇨🇦', rating: 1770, pool: [['can-david', 'J. David'], ['can-larin', 'C. Larin'], ['can-buchanan', 'T. Buchanan']] },
  Paraguay: { crest: '🇵🇾', rating: 1760, pool: [['par-sanabria', 'A. Sanabria'], ['par-almiron', 'M. Almirón'], ['par-enciso', 'J. Enciso']] },
  Colombie: { crest: '🇨🇴', rating: 1790, pool: [['col-munoz', 'D. Muñoz'], ['col-diaz', 'L. Díaz'], ['col-cordoba', 'J. Córdoba']] },
};

// Vrais scores CDM 2026 (élimination directe déjà jouée). [home, away]
const MATCHES = [
  { id: 'wc-can-mar', stage: 'Huitième de finale', home: 'Canada', away: 'Maroc', score: [0, 3], day: 1, hour: 18 },
  { id: 'wc-par-fra', stage: 'Huitième de finale', home: 'Paraguay', away: 'France', score: [0, 1], day: 1, hour: 21 },
  { id: 'wc-bra-nor', stage: 'Huitième de finale', home: 'Brésil', away: 'Norvège', score: [1, 2], day: 2, hour: 18 },
  { id: 'wc-mex-eng', stage: 'Huitième de finale', home: 'Mexique', away: 'Angleterre', score: [2, 3], day: 2, hour: 21 },
  { id: 'wc-por-esp', stage: 'Huitième de finale', home: 'Portugal', away: 'Espagne', score: [0, 1], day: 3, hour: 18 },
  { id: 'wc-usa-bel', stage: 'Huitième de finale', home: 'États-Unis', away: 'Belgique', score: [1, 4], day: 3, hour: 21 },
  { id: 'wc-arg-egy', stage: 'Huitième de finale', home: 'Argentine', away: 'Égypte', score: [3, 2], day: 4, hour: 18 },
  // 0-0 après prolongation, Suisse qualifiée aux tirs au but (4-3) → compte comme un NUL.
  { id: 'wc-sui-col', stage: 'Huitième de finale', home: 'Suisse', away: 'Colombie', score: [0, 0], day: 3, hour: 15 },
  { id: 'wc-fra-mar', stage: 'Quart de finale', home: 'France', away: 'Maroc', score: [2, 0], day: 4, hour: 21 },
  { id: 'wc-esp-bel', stage: 'Quart de finale', home: 'Espagne', away: 'Belgique', score: [2, 1], day: 5, hour: 18 },
  { id: 'wc-nor-eng', stage: 'Quart de finale', home: 'Norvège', away: 'Angleterre', score: [1, 2], day: 5, hour: 21 },
  { id: 'wc-arg-sui', stage: 'Quart de finale', home: 'Argentine', away: 'Suisse', score: [3, 1], day: 6, hour: 18 },
  { id: 'wc-fra-esp', stage: 'Demi-finale', home: 'France', away: 'Espagne', score: [0, 2], day: 6, hour: 21 },
  { id: 'wc-eng-arg', stage: 'Demi-finale', home: 'Angleterre', away: 'Argentine', score: [1, 2], day: 7, hour: 21 },
];

/** Répartit `n` buts sur les vrais buteurs de l'équipe (déterministe). */
function assignScorers(teamName, n, startMinute) {
  const pool = TEAMS[teamName].pool;
  const out = [];
  for (let i = 0; i < n; i++) {
    const [playerId, name] = pool[i % pool.length];
    out.push({ playerId, name, minute: Math.min(90, startMinute + i * 17) });
  }
  return out;
}

export function buildWorldCupDemo() {
  return MATCHES.map((m) => {
    const home = TEAMS[m.home];
    const away = TEAMS[m.away];
    const players = [
      ...home.pool.map(([id, name]) => ({ id, name, side: 'home' })),
      ...away.pool.map(([id, name]) => ({ id, name, side: 'away' })),
    ];
    const scorers = [
      ...assignScorers(m.home, m.score[0], 12),
      ...assignScorers(m.away, m.score[1], 20),
    ].sort((a, b) => a.minute - b.minute);

    return {
      id: m.id,
      competition: 'Coupe du Monde 2026',
      competitionCode: 'WC',
      stage: m.stage,
      homeTeam: m.home,
      awayTeam: m.away,
      homeCrest: home.crest,
      awayCrest: away.crest,
      homeRating: home.rating,
      awayRating: away.rating,
      kickoff: kickoff(m.day, m.hour),
      status: 'scheduled',
      isDemo: true,
      players,
      demoResult: { home: m.score[0], away: m.score[1], scorers },
    };
  });
}
