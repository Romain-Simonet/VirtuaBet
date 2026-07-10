import type { BetStatus, BetType, Match, UserStats } from '../../types';

/**
 * Mini « base de données » du mode démo, persistée dans le localStorage.
 * En production, tout ceci vit dans VOTRE base de données côté serveur.
 */

export interface StoredUser {
  id: string;
  pseudo: string;
  email: string;
  /** SHA-256 de `${salt}:${motDePasse}` — démo uniquement, le vrai hachage se fait côté serveur. */
  passwordHash: string;
  salt: string;
  avatar: string;
  balance: number;
  createdAt: string;
  stats: UserStats;
  /** Utilisateur de démonstration (accepte automatiquement les demandes d'ami). */
  isBot?: boolean;
}

export interface StoredBet {
  id: string;
  userId: string;
  matchId: string;
  matchLabel: string;
  type: BetType;
  selection: string;
  selectionLabel: string;
  odds: number;
  stake: number;
  potentialWin: number;
  status: BetStatus;
  placedAt: string;
  settledAt?: string;
}

/** Amitié confirmée entre deux utilisateurs (paire non ordonnée). */
export interface Friendship {
  a: string;
  b: string;
}

export interface StoredRequest {
  id: string;
  fromId: string;
  toId: string;
  createdAt: string;
}

const KEYS = {
  users: 'virtuabet.users',
  session: 'virtuabet.session',
  bets: 'virtuabet.bets',
  friendships: 'virtuabet.friendships',
  requests: 'virtuabet.requests',
  matches: 'virtuabet.matches',
  seedVersion: 'virtuabet.seedVersion',
} as const;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export const db = {
  getUsers: () => read<StoredUser[]>(KEYS.users, []),
  saveUsers: (users: StoredUser[]) => write(KEYS.users, users),

  getBets: () => read<StoredBet[]>(KEYS.bets, []),
  saveBets: (bets: StoredBet[]) => write(KEYS.bets, bets),

  getFriendships: () => read<Friendship[]>(KEYS.friendships, []),
  saveFriendships: (friendships: Friendship[]) => write(KEYS.friendships, friendships),

  getRequests: () => read<StoredRequest[]>(KEYS.requests, []),
  saveRequests: (requests: StoredRequest[]) => write(KEYS.requests, requests),

  getMatches: () => read<Match[]>(KEYS.matches, []),
  saveMatches: (matches: Match[]) => write(KEYS.matches, matches),

  getSessionUserId: () => read<string | null>(KEYS.session, null),
  setSessionUserId: (id: string | null) => write(KEYS.session, id),

  getSeedVersion: () => read<number>(KEYS.seedVersion, 0),
  setSeedVersion: (version: number) => write(KEYS.seedVersion, version),
};

export function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}
