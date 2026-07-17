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
import type { VirtuaBetApi } from './interface';

/**
 * Client REST vers VOTRE backend (base de données + API Ligue 1).
 *
 * Endpoints attendus (détaillés dans le README, section « Contrat d'API ») :
 *
 *   POST   /auth/register                    { pseudo, email, password } → User
 *   POST   /auth/login                       { identifier, password }    → User
 *   POST   /auth/logout                                                  → 204
 *   GET    /auth/me                                                      → User | 401
 *   PATCH  /users/me                         ProfileChanges              → User
 *   POST   /users/me/password                { currentPassword, newPassword } → 204
 *   GET    /users/me/balance                                             → { balance }
 *   GET    /matches                                                      → Match[]
 *   GET    /matches/:id                                                  → Match | 404
 *   POST   /bets                             PlaceBetInput               → Bet
 *   GET    /bets                                                         → Bet[]
 *   GET    /users/search?q=…                                             → PublicUser[]
 *   GET    /friends                                                      → PublicUser[]
 *   GET    /friends/requests                                             → FriendRequest[]
 *   POST   /friends/requests                 { userId }                  → 204
 *   POST   /friends/requests/:id/respond     { accept }                  → 204
 *   DELETE /friends/:id                                                  → 204
 *   GET    /friends/leaderboard                                          → PublicUser[]
 *
 * L'authentification repose sur un cookie de session (`credentials: 'include'`).
 * Pensez à configurer CORS côté backend avec `Access-Control-Allow-Credentials`.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function createHttpApi(baseUrl: string): VirtuaBetApi {
  const base = baseUrl.replace(/\/+$/, '');

  async function request<T>(
    path: string,
    options: { method?: string; body?: unknown } = {},
  ): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${base}${path}`, {
        method: options.method ?? 'GET',
        credentials: 'include',
        headers: options.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
    } catch {
      throw new ApiError('Serveur injoignable. Vérifiez votre connexion.', 0);
    }

    if (!response.ok) {
      let message = `Erreur ${response.status}`;
      try {
        const data = (await response.json()) as { message?: string; error?: string };
        message = data.message ?? data.error ?? message;
      } catch {
        // corps non-JSON : on garde le message générique
      }
      throw new ApiError(message, response.status);
    }

    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  }

  return {
    register(input: RegisterInput): Promise<User> {
      return request<User>('/auth/register', { method: 'POST', body: input });
    },

    login(identifier: string, password: string): Promise<User> {
      return request<User>('/auth/login', { method: 'POST', body: { identifier, password } });
    },

    logout(): Promise<void> {
      return request<void>('/auth/logout', { method: 'POST' });
    },

    async getCurrentUser(): Promise<User | null> {
      try {
        return await request<User>('/auth/me');
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return null;
        }
        throw error;
      }
    },

    updateProfile(changes: ProfileChanges): Promise<User> {
      return request<User>('/users/me', { method: 'PATCH', body: changes });
    },

    changePassword(currentPassword: string, newPassword: string): Promise<void> {
      return request<void>('/users/me/password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
    },

    async getBalance(): Promise<number> {
      const { balance } = await request<{ balance: number }>('/users/me/balance');
      return balance;
    },

    getMatches(): Promise<Match[]> {
      return request<Match[]>('/matches');
    },

    async getMatch(id: string): Promise<Match | null> {
      try {
        return await request<Match>(`/matches/${encodeURIComponent(id)}`);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          return null;
        }
        throw error;
      }
    },

    placeBet(input: PlaceBetInput): Promise<Bet> {
      return request<Bet>('/bets', { method: 'POST', body: input });
    },

    getMyBets(): Promise<Bet[]> {
      return request<Bet[]>('/bets');
    },

    searchUsers(query: string): Promise<PublicUser[]> {
      return request<PublicUser[]>(`/users/search?q=${encodeURIComponent(query)}`);
    },

    getFriends(): Promise<PublicUser[]> {
      return request<PublicUser[]>('/friends');
    },

    getFriendRequests(): Promise<FriendRequest[]> {
      return request<FriendRequest[]>('/friends/requests');
    },

    getSentRequests(): Promise<PublicUser[]> {
      return request<PublicUser[]>('/friends/requests/sent');
    },

    sendFriendRequest(userId: string): Promise<void> {
      return request<void>('/friends/requests', { method: 'POST', body: { userId } });
    },

    respondToFriendRequest(requestId: string, accept: boolean): Promise<void> {
      return request<void>(`/friends/requests/${encodeURIComponent(requestId)}/respond`, {
        method: 'POST',
        body: { accept },
      });
    },

    removeFriend(friendId: string): Promise<void> {
      return request<void>(`/friends/${encodeURIComponent(friendId)}`, { method: 'DELETE' });
    },

    getLeaderboard(): Promise<PublicUser[]> {
      return request<PublicUser[]>('/friends/leaderboard');
    },

    getDemoStatus(): Promise<{ total: number; pending: number }> {
      return request<{ total: number; pending: number }>('/demo/status');
    },

    simulateDemo(): Promise<{ simulated: number }> {
      return request<{ simulated: number }>('/demo/simulate', { method: 'POST' });
    },

    resetDemo(): Promise<{ reset: number }> {
      return request<{ reset: number }>('/demo/reset', { method: 'POST' });
    },
  };
}
