import type {
  Bet,
  FriendRequest,
  Match,
  PlaceBetInput,
  ProfileChanges,
  PublicUser,
  RegisterInput,
  User,
} from '../types';

/**
 * Contrat de l'API VirtuaBet.
 *
 * Deux implémentations existent :
 *  - `src/api/mock/`  : mode démo, données en localStorage (aucun serveur requis) ;
 *  - `src/api/http.ts`: client REST prêt à brancher sur VOTRE backend
 *    (voir le README pour le détail des endpoints attendus).
 */
export interface VirtuaBetApi {
  // ── Authentification ────────────────────────────────────────────────
  register(input: RegisterInput): Promise<User>;
  /** `identifier` accepte le pseudo ou l'email. */
  login(identifier: string, password: string): Promise<User>;
  logout(): Promise<void>;
  /** Renvoie l'utilisateur de la session en cours, ou `null` si déconnecté. */
  getCurrentUser(): Promise<User | null>;

  // ── Profil ──────────────────────────────────────────────────────────
  updateProfile(changes: ProfileChanges): Promise<User>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;

  // ── Solde ───────────────────────────────────────────────────────────
  getBalance(): Promise<number>;

  // ── Matchs (alimentés par votre API Ligue 1 côté backend) ──────────
  getMatches(): Promise<Match[]>;
  getMatch(id: string): Promise<Match | null>;

  // ── Paris ───────────────────────────────────────────────────────────
  placeBet(input: PlaceBetInput): Promise<Bet>;
  getMyBets(): Promise<Bet[]>;

  // ── Amis & podium ───────────────────────────────────────────────────
  searchUsers(query: string): Promise<PublicUser[]>;
  getFriends(): Promise<PublicUser[]>;
  /** Demandes d'ami reçues (en attente de votre réponse). */
  getFriendRequests(): Promise<FriendRequest[]>;
  /** Demandes d'ami que VOUS avez envoyées et qui sont en attente. */
  getSentRequests(): Promise<PublicUser[]>;
  sendFriendRequest(userId: string): Promise<void>;
  respondToFriendRequest(requestId: string, accept: boolean): Promise<void>;
  removeFriend(friendId: string): Promise<void>;
  /** Classement entre amis (vous + vos amis), trié par solde décroissant. */
  getLeaderboard(): Promise<PublicUser[]>;

  // ── Simulation de démonstration (matchs CDM 2026 pré-enregistrés) ────
  getDemoStatus(): Promise<{ total: number; pending: number }>;
  /** Révèle les résultats des matchs de démo et règle les paris. */
  simulateDemo(): Promise<{ simulated: number }>;
  /** Remet les matchs de démo « à venir » pour rejouer la démonstration. */
  resetDemo(): Promise<{ reset: number }>;
}
