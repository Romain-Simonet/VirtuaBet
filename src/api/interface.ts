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
  getFriendRequests(): Promise<FriendRequest[]>;
  sendFriendRequest(userId: string): Promise<void>;
  respondToFriendRequest(requestId: string, accept: boolean): Promise<void>;
  removeFriend(friendId: string): Promise<void>;
  /** Classement entre amis (vous + vos amis), trié par solde décroissant. */
  getLeaderboard(): Promise<PublicUser[]>;

  // ── Outils de démo (mock uniquement) ────────────────────────────────
  /** Règle aléatoirement un pari en attente. Absent en mode backend. */
  simulateSettleBet?(betId: string): Promise<Bet>;
}
