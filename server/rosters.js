/**
 * Effectifs « buteurs » par club de Ligue 1 : liste des joueurs sur lesquels on
 * peut parier « buteur du match ». Sert à alimenter le marché buteur de CHAQUE
 * match — qu'il vienne du seed ou de l'API football-data (dont le tier gratuit
 * ne fournit pas les joueurs par match).
 *
 * Les cotes buteur elles-mêmes sont générées ensuite par server/odds.js.
 */

function norm(text) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Clé = nom court du club (comme renvoyé par football-data). */
const ROSTERS = {
  'paris sg': [
    { id: 'psg-dembele', name: 'O. Dembélé' },
    { id: 'psg-barcola', name: 'B. Barcola' },
    { id: 'psg-doue', name: 'D. Doué' },
    { id: 'psg-kvaratskhelia', name: 'K. Kvaratskhelia' },
    { id: 'psg-ramos', name: 'G. Ramos' },
  ],
  marseille: [
    { id: 'om-aubameyang', name: 'P.-E. Aubameyang' },
    { id: 'om-greenwood', name: 'M. Greenwood' },
    { id: 'om-gouiri', name: 'A. Gouiri' },
    { id: 'om-maupay', name: 'N. Maupay' },
    { id: 'om-harit', name: 'A. Harit' },
  ],
  monaco: [
    { id: 'asm-balogun', name: 'F. Balogun' },
    { id: 'asm-embolo', name: 'B. Embolo' },
    { id: 'asm-minamino', name: 'T. Minamino' },
    { id: 'asm-golovin', name: 'A. Golovin' },
    { id: 'asm-akliouche', name: 'M. Akliouche' },
  ],
  lyon: [
    { id: 'ol-lacazette', name: 'A. Lacazette' },
    { id: 'ol-mikautadze', name: 'G. Mikautadze' },
    { id: 'ol-fofana', name: 'M. Fofana' },
    { id: 'ol-cherki', name: 'R. Cherki' },
    { id: 'ol-nuamah', name: 'E. Nuamah' },
  ],
  lille: [
    { id: 'losc-david', name: 'J. David' },
    { id: 'losc-zhegrova', name: 'E. Zhegrova' },
    { id: 'losc-haraldsson', name: 'H. Haraldsson' },
    { id: 'losc-cabella', name: 'R. Cabella' },
    { id: 'losc-fernandez-pardo', name: 'M. Fernández-Pardo' },
  ],
  lens: [
    { id: 'rcl-said', name: 'W. Saïd' },
    { id: 'rcl-thomasson', name: 'A. Thomasson' },
    { id: 'rcl-nzola', name: 'M. Nzola' },
    { id: 'rcl-satriano', name: 'M. Satriano' },
    { id: 'rcl-fofana', name: 'D. Fofana' },
  ],
  nice: [
    { id: 'ogcn-guessand', name: 'E. Guessand' },
    { id: 'ogcn-laborde', name: 'G. Laborde' },
    { id: 'ogcn-cho', name: 'M. Cho' },
    { id: 'ogcn-boga', name: 'J. Boga' },
    { id: 'ogcn-moffi', name: 'T. Moffi' },
  ],
  rennes: [
    { id: 'srfc-kalimuendo', name: 'A. Kalimuendo' },
    { id: 'srfc-blas', name: 'L. Blas' },
    { id: 'srfc-gouiri', name: 'A. Gouiri' },
    { id: 'srfc-embolo', name: 'B. Embolo' },
    { id: 'srfc-lepaul', name: 'E. Le Paul' },
  ],
  strasbourg: [
    { id: 'rcsa-emegha', name: 'E. Emegha' },
    { id: 'rcsa-bakwa', name: 'D. Bakwa' },
    { id: 'rcsa-lemarechal', name: 'F. Lemaréchal' },
    { id: 'rcsa-nanasi', name: 'A. Nanasi' },
  ],
  brest: [
    { id: 'sb29-ajorque', name: 'L. Ajorque' },
    { id: 'sb29-sima', name: 'A. Sima' },
    { id: 'sb29-delcastillo', name: 'R. Del Castillo' },
    { id: 'sb29-doumbia', name: 'M. Doumbia' },
  ],
  toulouse: [
    { id: 'tfc-magri', name: 'F. Magri' },
    { id: 'tfc-gboho', name: 'Y. Gboho' },
    { id: 'tfc-babicka', name: 'S. Babicka' },
    { id: 'tfc-vossah', name: 'C. Vossah' },
  ],
  nantes: [
    { id: 'fcn-simon', name: 'M. Simon' },
    { id: 'fcn-abline', name: 'M. Abline' },
    { id: 'fcn-mohamed', name: 'M. Mohamed' },
    { id: 'fcn-guirassy', name: 'N. Guirassy' },
  ],
  auxerre: [
    { id: 'aja-sinayoko', name: 'L. Sinayoko' },
    { id: 'aja-danois', name: 'G. Danois' },
    { id: 'aja-perrin', name: 'H. Perrin' },
    { id: 'aja-namaso', name: 'B. Namaso' },
  ],
  angers: [
    { id: 'sco-elmelali', name: 'F. El Melali' },
    { id: 'sco-diony', name: 'L. Diony' },
    { id: 'sco-cherif', name: 'H. Chérif' },
    { id: 'sco-belkhdim', name: 'H. Belkhdim' },
  ],
  'le havre': [
    { id: 'hac-kechta', name: 'I. Kechta' },
    { id: 'hac-soumare', name: 'Y. Soumaré' },
    { id: 'hac-ndiaye', name: 'A. Ndiaye' },
    { id: 'hac-grandsir', name: 'S. Grandsir' },
  ],
  metz: [
    { id: 'fcm-diallo', name: 'H. Diallo' },
    { id: 'fcm-sane', name: 'L. Sané' },
    { id: 'fcm-hein', name: 'G. Hein' },
    { id: 'fcm-tsitaishvili', name: 'G. Tsitaishvili' },
  ],
  lorient: [
    { id: 'fcl-tosin', name: 'B. Tosin' },
    { id: 'fcl-lepenant', name: 'J. Le Cardinal' },
    { id: 'fcl-karim', name: 'A. Karim' },
    { id: 'fcl-soumano', name: 'M. Soumano' },
  ],
  'paris fc': [
    { id: 'pfc-lopez', name: 'P. Lopez' },
    { id: 'pfc-krasso', name: 'J.-P. Krasso' },
    { id: 'pfc-simon', name: 'M. Simon' },
    { id: 'pfc-kebbal', name: 'I. Kebbal' },
  ],
  // Promus 2026-27 (effectifs approximatifs) :
  'le mans': [
    { id: 'lemans-diarra', name: 'P. Diarra' },
    { id: 'lemans-fofana', name: 'K. Fofana' },
    { id: 'lemans-lahne', name: 'A. Lahne' },
    { id: 'lemans-hamache', name: 'S. Hamache' },
  ],
  troyes: [
    { id: 'estac-balde', name: 'M. Baldé' },
    { id: 'estac-kaboré', name: 'C. Kaboré' },
    { id: 'estac-palmer', name: 'T. Palmer' },
    { id: 'estac-vincent', name: 'R. Vincent' },
  ],
};

/** Alias de noms de club (variantes possibles côté API). */
const ALIASES = {
  'paris saint-germain': 'paris sg',
  psg: 'paris sg',
  'olympique de marseille': 'marseille',
  'olympique marseille': 'marseille',
  'olympique lyonnais': 'lyon',
  'olympique lyon': 'lyon',
  'as monaco': 'monaco',
  'losc lille': 'lille',
  'rc lens': 'lens',
  'ogc nice': 'nice',
  'stade rennais': 'rennes',
  'rc strasbourg': 'strasbourg',
  'stade brestois': 'brest',
  'fc nantes': 'nantes',
  'aj auxerre': 'auxerre',
  'angers sco': 'angers',
  'fc metz': 'metz',
  'fc lorient': 'lorient',
};

/** Candidats buteurs d'une équipe (liste vide si club inconnu). */
export function scorerCandidates(teamName) {
  const key = norm(teamName);
  return ROSTERS[key] ?? ROSTERS[ALIASES[key]] ?? [];
}

/** Attache les candidats buteurs (home + away) à un match sans joueurs. */
export function attachScorerCandidates(match) {
  if (match.players && match.players.length > 0) return match;
  const home = scorerCandidates(match.homeTeam).map((p) => ({ ...p, side: 'home' }));
  const away = scorerCandidates(match.awayTeam).map((p) => ({ ...p, side: 'away' }));
  match.players = [...home, ...away];
  return match;
}
