import type { Match } from '../../types';
import type { StoredUser } from './db';

/**
 * Données d'exemple du mode démo.
 *
 * Les matchs imitent la forme des données que votre API Ligue 1 fournira :
 * remplacez-les côté backend, le frontend n'a pas besoin de changer.
 * Incrémentez `SEED_VERSION` pour régénérer les données de démo au prochain
 * chargement (les comptes créés par de vrais visiteurs sont conservés).
 */
export const SEED_VERSION = 1;

/** Joueurs fictifs de démonstration — cherchez-les dans l'onglet Amis ! */
export function buildBots(): StoredUser[] {
  return [
    {
      id: 'bot-lea',
      pseudo: 'Léa',
      email: 'lea@virtuabet.demo',
      passwordHash: '',
      salt: '',
      avatar: '🦊',
      balance: 1520,
      createdAt: '2026-01-12T10:00:00.000Z',
      stats: { betsPlaced: 24, betsWon: 11, betsLost: 13, totalWinnings: 830 },
      isBot: true,
    },
    {
      id: 'bot-maxime',
      pseudo: 'Maxime',
      email: 'maxime@virtuabet.demo',
      passwordHash: '',
      salt: '',
      avatar: '🐺',
      balance: 640,
      createdAt: '2026-02-03T18:30:00.000Z',
      stats: { betsPlaced: 31, betsWon: 9, betsLost: 22, totalWinnings: 410 },
      isBot: true,
    },
    {
      id: 'bot-sofiane',
      pseudo: 'Sofiane',
      email: 'sofiane@virtuabet.demo',
      passwordHash: '',
      salt: '',
      avatar: '🦁',
      balance: 2340,
      createdAt: '2025-11-21T09:15:00.000Z',
      stats: { betsPlaced: 42, betsWon: 23, betsLost: 19, totalWinnings: 1980 },
      isBot: true,
    },
  ];
}

/** Coup d'envoi à J+`days` à `hour`h`minute`, relatif au chargement de la démo. */
function kickoffAt(days: number, hour: number, minute = 0): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export function buildMatches(): Match[] {
  return [
    {
      id: 'm-psg-om',
      competition: 'Ligue 1',
      matchday: 1,
      homeTeam: 'Paris SG',
      awayTeam: 'Marseille',
      kickoff: kickoffAt(1, 21, 0),
      image: '/images/matches/psg-om.jpg',
      status: 'scheduled',
      odds: { home: 1.45, draw: 4.6, away: 6.5 },
      players: [
        { id: 'p-dembele', name: 'O. Dembélé', side: 'home', scorerOdds: 2.1 },
        { id: 'p-barcola', name: 'B. Barcola', side: 'home', scorerOdds: 2.6 },
        { id: 'p-doue', name: 'D. Doué', side: 'home', scorerOdds: 3.2 },
        { id: 'p-aubameyang', name: 'P.-E. Aubameyang', side: 'away', scorerOdds: 3.4 },
        { id: 'p-greenwood', name: 'M. Greenwood', side: 'away', scorerOdds: 3.6 },
        { id: 'p-gouiri', name: 'A. Gouiri', side: 'away', scorerOdds: 4.2 },
      ],
    },
    {
      id: 'm-ol-monaco',
      competition: 'Ligue 1',
      matchday: 1,
      homeTeam: 'Lyon',
      awayTeam: 'Monaco',
      kickoff: kickoffAt(2, 17, 0),
      image: '/images/matches/ol-monaco.jpg',
      status: 'scheduled',
      odds: { home: 2.55, draw: 3.4, away: 2.7 },
      players: [
        { id: 'p-lacazette', name: 'A. Lacazette', side: 'home', scorerOdds: 2.9 },
        { id: 'p-mikautadze', name: 'G. Mikautadze', side: 'home', scorerOdds: 3.1 },
        { id: 'p-fofana', name: 'M. Fofana', side: 'home', scorerOdds: 4.0 },
        { id: 'p-balogun', name: 'F. Balogun', side: 'away', scorerOdds: 3.0 },
        { id: 'p-minamino', name: 'T. Minamino', side: 'away', scorerOdds: 4.2 },
        { id: 'p-golovin', name: 'A. Golovin', side: 'away', scorerOdds: 4.5 },
      ],
    },
    {
      id: 'm-lille-lens',
      competition: 'Ligue 1',
      matchday: 1,
      homeTeam: 'Lille',
      awayTeam: 'Lens',
      kickoff: kickoffAt(3, 20, 45),
      image: '/images/matches/lille-lens.jpg',
      status: 'scheduled',
      odds: { home: 2.3, draw: 3.2, away: 3.1 },
      players: [
        { id: 'p-david', name: 'J. David', side: 'home', scorerOdds: 2.5 },
        { id: 'p-zhegrova', name: 'E. Zhegrova', side: 'home', scorerOdds: 3.5 },
        { id: 'p-haraldsson', name: 'H. Haraldsson', side: 'home', scorerOdds: 3.9 },
        { id: 'p-said', name: 'W. Saïd', side: 'away', scorerOdds: 3.6 },
        { id: 'p-thauvin', name: 'F. Thauvin', side: 'away', scorerOdds: 3.8 },
        { id: 'p-nzola', name: 'M. Nzola', side: 'away', scorerOdds: 4.1 },
      ],
    },
    {
      id: 'm-rennes-nantes',
      competition: 'Ligue 1',
      matchday: 1,
      homeTeam: 'Rennes',
      awayTeam: 'Nantes',
      kickoff: kickoffAt(4, 15, 0),
      image: '/images/matches/rennes-nantes.jpg',
      status: 'scheduled',
      odds: { home: 1.95, draw: 3.5, away: 4.0 },
      players: [
        { id: 'p-kalimuendo', name: 'A. Kalimuendo', side: 'home', scorerOdds: 2.8 },
        { id: 'p-blas', name: 'L. Blas', side: 'home', scorerOdds: 3.7 },
        { id: 'p-gomez', name: 'C. Gomez', side: 'home', scorerOdds: 4.3 },
        { id: 'p-simon', name: 'M. Simon', side: 'away', scorerOdds: 3.9 },
        { id: 'p-abline', name: 'M. Abline', side: 'away', scorerOdds: 4.0 },
        { id: 'p-mohamed', name: 'M. Mohamed', side: 'away', scorerOdds: 4.4 },
      ],
    },
    {
      id: 'm-nice-strasbourg',
      competition: 'Ligue 1',
      matchday: 1,
      homeTeam: 'Nice',
      awayTeam: 'Strasbourg',
      kickoff: kickoffAt(5, 17, 5),
      image: '/images/matches/nice-strasbourg.jpg',
      status: 'scheduled',
      odds: { home: 2.15, draw: 3.3, away: 3.4 },
      players: [
        { id: 'p-guessand', name: 'E. Guessand', side: 'home', scorerOdds: 3.0 },
        { id: 'p-laborde', name: 'G. Laborde', side: 'home', scorerOdds: 3.3 },
        { id: 'p-cho', name: 'M. Cho', side: 'home', scorerOdds: 3.8 },
        { id: 'p-emegha', name: 'E. Emegha', side: 'away', scorerOdds: 3.2 },
        { id: 'p-bakwa', name: 'D. Bakwa', side: 'away', scorerOdds: 4.0 },
        { id: 'p-lemarechal', name: 'F. Lemaréchal', side: 'away', scorerOdds: 4.6 },
      ],
    },
    {
      id: 'm-toulouse-brest',
      competition: 'Ligue 1',
      matchday: 1,
      homeTeam: 'Toulouse',
      awayTeam: 'Brest',
      kickoff: kickoffAt(6, 19, 0),
      image: '/images/matches/toulouse-brest.jpg',
      status: 'scheduled',
      odds: { home: 2.4, draw: 3.25, away: 3.0 },
      players: [
        { id: 'p-magri', name: 'F. Magri', side: 'home', scorerOdds: 3.4 },
        { id: 'p-gboho', name: 'Y. Gboho', side: 'home', scorerOdds: 3.9 },
        { id: 'p-babicka', name: 'S. Babicka', side: 'home', scorerOdds: 4.2 },
        { id: 'p-ajorque', name: 'L. Ajorque', side: 'away', scorerOdds: 3.3 },
        { id: 'p-sima', name: 'A. Sima', side: 'away', scorerOdds: 3.7 },
        { id: 'p-delcastillo', name: 'R. Del Castillo', side: 'away', scorerOdds: 4.1 },
      ],
    },
    {
      id: 'm-montpellier-auxerre',
      competition: 'Ligue 1',
      matchday: 34,
      homeTeam: 'Montpellier',
      awayTeam: 'Auxerre',
      kickoff: kickoffAt(-1, 19, 0),
      image: '/images/matches/montpellier-auxerre.jpg',
      status: 'finished',
      odds: { home: 2.6, draw: 3.2, away: 2.8 },
      score: { home: 2, away: 1 },
      scorers: [
        { playerId: 'p-savanier', name: 'T. Savanier', minute: 23 },
        { playerId: 'p-khazri', name: 'W. Khazri', minute: 58 },
        { playerId: 'p-perrin', name: 'L. Perrin', minute: 71 },
      ],
      players: [
        { id: 'p-savanier', name: 'T. Savanier', side: 'home', scorerOdds: 3.1 },
        { id: 'p-khazri', name: 'W. Khazri', side: 'home', scorerOdds: 3.5 },
        { id: 'p-perrin', name: 'L. Perrin', side: 'away', scorerOdds: 3.8 },
        { id: 'p-hein', name: 'G. Hein', side: 'away', scorerOdds: 4.0 },
      ],
    },
    {
      id: 'm-angers-reims',
      competition: 'Ligue 1',
      matchday: 34,
      homeTeam: 'Angers',
      awayTeam: 'Reims',
      kickoff: kickoffAt(-2, 15, 0),
      image: '/images/matches/angers-reims.jpg',
      status: 'finished',
      odds: { home: 2.9, draw: 3.0, away: 2.7 },
      score: { home: 0, away: 0 },
      scorers: [],
      players: [
        { id: 'p-elmelali', name: 'F. El Melali', side: 'home', scorerOdds: 3.9 },
        { id: 'p-diony', name: 'L. Diony', side: 'home', scorerOdds: 4.1 },
        { id: 'p-ito', name: 'J. Ito', side: 'away', scorerOdds: 3.6 },
        { id: 'p-nakamura', name: 'K. Nakamura', side: 'away', scorerOdds: 3.7 },
      ],
    },
  ];
}
