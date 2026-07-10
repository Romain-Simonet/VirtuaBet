/**
 * Types partagés de VirtuaBet.
 *
 * Ces types définissent aussi le contrat de données attendu de votre backend :
 * si votre API renvoie des objets de cette forme, le frontend fonctionne tel quel.
 */

export interface UserStats {
  betsPlaced: number;
  betsWon: number;
  betsLost: number;
  /** Gains nets cumulés (gains encaissés − mises des paris gagnés). */
  totalWinnings: number;
}

/** Utilisateur connecté (données privées, jamais exposées aux autres joueurs). */
export interface User {
  id: string;
  pseudo: string;
  email: string;
  /** Emoji d'avatar choisi dans le profil. */
  avatar: string;
  /** Solde en VirtuaCoins (VC), monnaie 100 % virtuelle. */
  balance: number;
  createdAt: string;
  stats: UserStats;
}

/** Profil public d'un joueur (amis, recherche, classement). */
export interface PublicUser {
  id: string;
  pseudo: string;
  avatar: string;
  balance: number;
  totalWinnings: number;
  betsWon: number;
}

export type MatchStatus = 'scheduled' | 'live' | 'finished';

export interface MatchOdds {
  home: number;
  draw: number;
  away: number;
}

/** Joueur sur lequel on peut parier « buteur du match ». */
export interface Player {
  id: string;
  name: string;
  side: 'home' | 'away';
  scorerOdds: number;
}

/** Buteur réel d'un match terminé (fourni par votre API Ligue 1). */
export interface Scorer {
  playerId: string;
  name: string;
  minute: number;
}

export interface Match {
  id: string;
  competition: string;
  matchday: number;
  homeTeam: string;
  awayTeam: string;
  /** Date/heure du coup d'envoi, au format ISO 8601. */
  kickoff: string;
  /** Chemin de l'affiche du match, ex. « /images/matches/psg-om.jpg ». */
  image: string;
  status: MatchStatus;
  odds: MatchOdds;
  players: Player[];
  score?: { home: number; away: number };
  scorers?: Scorer[];
}

export type BetType = 'result' | 'scorer';
export type BetStatus = 'pending' | 'won' | 'lost';

export interface Bet {
  id: string;
  userId: string;
  matchId: string;
  /** Libellé du match au moment du pari, ex. « PSG — OM ». */
  matchLabel: string;
  type: BetType;
  /** 'home' | 'draw' | 'away' pour un pari résultat, id du joueur pour un pari buteur. */
  selection: string;
  /** Libellé lisible de la sélection, ex. « Victoire PSG » ou « O. Dembélé buteur ». */
  selectionLabel: string;
  odds: number;
  stake: number;
  potentialWin: number;
  status: BetStatus;
  placedAt: string;
  settledAt?: string;
}

export interface FriendRequest {
  id: string;
  from: PublicUser;
  createdAt: string;
}

export interface RegisterInput {
  pseudo: string;
  email: string;
  password: string;
}

export interface PlaceBetInput {
  matchId: string;
  type: BetType;
  selection: string;
  stake: number;
}

export interface ProfileChanges {
  pseudo?: string;
  email?: string;
  avatar?: string;
}
