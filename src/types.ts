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

/** Tous les marchés de cotes d'un match (résolus côté serveur). */
export interface MatchMarkets {
  result: MatchOdds;
  doubleChance: { '1x': number; '12': number; x2: number };
  overUnder: { line: number; over: number; under: number };
  btts: { yes: number; no: number };
}

/** Clé de marché sur laquelle on peut parier. */
export type MarketKey = 'result' | 'double_chance' | 'over_under' | 'btts' | 'scorer';

/** Joueur sur lequel on peut parier « buteur du match ». */
export interface Player {
  id: string;
  name: string;
  side: 'home' | 'away';
  scorerOdds: number;
}

/** Buteur réel d'un match terminé. */
export interface Scorer {
  playerId: string;
  name: string;
  minute: number;
}

export interface Match {
  id: string;
  competition: string;
  competitionCode: string;
  matchday: number;
  /** Tour de compétition, ex. « Demi-finale » (compétitions à élimination directe). */
  stage?: string;
  homeTeam: string;
  awayTeam: string;
  /** Écusson / drapeau : URL d'image OU emoji. */
  homeCrest?: string | null;
  awayCrest?: string | null;
  /** Date/heure du coup d'envoi, au format ISO 8601. */
  kickoff: string;
  /** Affiche du match (souvent vide → visuel de repli). */
  image: string;
  status: MatchStatus;
  /** Marché résultat (1X2), raccourci pratique de `markets.result`. */
  odds: MatchOdds;
  markets?: MatchMarkets;
  players: Player[];
  score?: { home: number; away: number };
  scorers?: Scorer[];
}

export type BetType = 'simple' | 'combo';
export type BetStatus = 'pending' | 'won' | 'lost';
/** Une jambe peut être « void » (remboursée) si son résultat est indéterminable. */
export type LegStatus = 'pending' | 'won' | 'lost' | 'void';

/** Une sélection d'un coupon (une jambe). */
export interface BetLeg {
  matchId: string;
  matchLabel: string;
  market: MarketKey;
  selection: string;
  selectionLabel: string;
  odds: number;
  status: LegStatus;
  /** Résultat du match une fois terminé (affiché dans l'historique). */
  matchScore?: { home: number; away: number };
  matchScorers?: { name: string; minute: number }[];
}

/** Un coupon : pari simple (1 jambe) ou combiné (N jambes). */
export interface Bet {
  id: string;
  type: BetType;
  legs: BetLeg[];
  stake: number;
  /** Cote totale = produit des cotes des jambes. */
  totalOdds: number;
  potentialWin: number;
  status: BetStatus;
  placedAt: string;
  settledAt?: string;
}

/** Une sélection envoyée au serveur (la cote fait foi côté serveur). */
export interface SelectionInput {
  matchId: string;
  market: MarketKey;
  selection: string;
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
  stake: number;
  selections: SelectionInput[];
}

export interface ProfileChanges {
  pseudo?: string;
  email?: string;
  avatar?: string;
}
