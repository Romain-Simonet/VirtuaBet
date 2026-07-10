import type {
  Bet,
  FriendRequest,
  Match,
  PlaceBetInput,
  ProfileChanges,
  PublicUser,
  RegisterInput,
  User,
} from '../../types';
import type { VirtuaBetApi } from '../interface';
import { db, hashPassword, uid, type StoredBet, type StoredUser } from './db';
import { buildBots, buildMatches, SEED_VERSION } from './seed';

/**
 * Implémentation « mode démo » de l'API : tout est stocké dans le navigateur.
 * Elle reproduit fidèlement le comportement attendu du futur backend
 * (validation des mises, cotes vérifiées côté « serveur », etc.).
 */

const STARTING_BALANCE = 1000;
const MIN_PASSWORD_LENGTH = 6;

/** Petite latence artificielle pour des états de chargement réalistes. */
function delay(ms = 250): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function ensureSeeded(): void {
  if (db.getSeedVersion() === SEED_VERSION) {
    return;
  }
  // On (ré)injecte bots et matchs sans toucher aux comptes réels existants.
  const realUsers = db.getUsers().filter((user) => !user.isBot);
  db.saveUsers([...buildBots(), ...realUsers]);
  db.saveMatches(buildMatches());
  db.setSeedVersion(SEED_VERSION);
}

function toUser(stored: StoredUser): User {
  return {
    id: stored.id,
    pseudo: stored.pseudo,
    email: stored.email,
    avatar: stored.avatar,
    balance: stored.balance,
    createdAt: stored.createdAt,
    stats: { ...stored.stats },
  };
}

function toPublicUser(stored: StoredUser): PublicUser {
  return {
    id: stored.id,
    pseudo: stored.pseudo,
    avatar: stored.avatar,
    balance: stored.balance,
    totalWinnings: stored.stats.totalWinnings,
    betsWon: stored.stats.betsWon,
  };
}

function toBet(stored: StoredBet): Bet {
  return { ...stored };
}

function requireSession(): StoredUser {
  const sessionId = db.getSessionUserId();
  const user = sessionId ? db.getUsers().find((candidate) => candidate.id === sessionId) : undefined;
  if (!user) {
    throw new Error('Session expirée. Veuillez vous reconnecter.');
  }
  return user;
}

function saveUser(updated: StoredUser): void {
  db.saveUsers(db.getUsers().map((user) => (user.id === updated.id ? updated : user)));
}

/** Prévient l'interface qu'un solde a changé (affichage temps réel). */
function emitBalanceUpdate(balance: number): void {
  window.dispatchEvent(new CustomEvent<number>('virtuabet:balance', { detail: balance }));
}

function areFriends(userIdA: string, userIdB: string): boolean {
  return db
    .getFriendships()
    .some(
      (friendship) =>
        (friendship.a === userIdA && friendship.b === userIdB) ||
        (friendship.a === userIdB && friendship.b === userIdA),
    );
}

function normalizePseudo(pseudo: string): string {
  return pseudo.trim().toLowerCase();
}

export const mockApi: VirtuaBetApi = {
  async register(input: RegisterInput): Promise<User> {
    ensureSeeded();
    await delay();

    const pseudo = input.pseudo.trim();
    const email = input.email.trim().toLowerCase();

    if (pseudo.length < 3 || pseudo.length > 20) {
      throw new Error('Le pseudo doit faire entre 3 et 20 caractères.');
    }
    if (!/^[\w.à-öø-ÿÀ-ÖØ-Þ-]+$/i.test(pseudo)) {
      throw new Error('Le pseudo ne peut contenir que lettres, chiffres, tirets et points.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Adresse email invalide.');
    }
    if (input.password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);
    }

    const users = db.getUsers();
    if (users.some((user) => normalizePseudo(user.pseudo) === normalizePseudo(pseudo))) {
      throw new Error('Ce pseudo est déjà pris.');
    }
    if (users.some((user) => user.email === email)) {
      throw new Error('Un compte existe déjà avec cet email.');
    }

    const salt = uid('salt');
    const newUser: StoredUser = {
      id: uid('user'),
      pseudo,
      email,
      passwordHash: await hashPassword(input.password, salt),
      salt,
      avatar: '⚽',
      balance: STARTING_BALANCE,
      createdAt: new Date().toISOString(),
      stats: { betsPlaced: 0, betsWon: 0, betsLost: 0, totalWinnings: 0 },
    };
    db.saveUsers([...users, newUser]);
    db.setSessionUserId(newUser.id);

    // Petit accueil : Léa (utilisatrice de démo) envoie une demande d'ami.
    const requests = db.getRequests();
    db.saveRequests([
      ...requests,
      { id: uid('req'), fromId: 'bot-lea', toId: newUser.id, createdAt: new Date().toISOString() },
    ]);

    return toUser(newUser);
  },

  async login(identifier: string, password: string): Promise<User> {
    ensureSeeded();
    await delay();

    const needle = identifier.trim().toLowerCase();
    const user = db
      .getUsers()
      .find(
        (candidate) =>
          normalizePseudo(candidate.pseudo) === needle || candidate.email === needle,
      );

    if (!user || user.isBot) {
      throw new Error('Identifiants incorrects.');
    }
    const hash = await hashPassword(password, user.salt);
    if (hash !== user.passwordHash) {
      throw new Error('Identifiants incorrects.');
    }

    db.setSessionUserId(user.id);
    return toUser(user);
  },

  async logout(): Promise<void> {
    await delay(100);
    db.setSessionUserId(null);
  },

  async getCurrentUser(): Promise<User | null> {
    ensureSeeded();
    await delay(100);
    const sessionId = db.getSessionUserId();
    const user = sessionId
      ? db.getUsers().find((candidate) => candidate.id === sessionId)
      : undefined;
    return user ? toUser(user) : null;
  },

  async updateProfile(changes: ProfileChanges): Promise<User> {
    await delay();
    const user = requireSession();
    const users = db.getUsers();

    if (changes.pseudo !== undefined) {
      const pseudo = changes.pseudo.trim();
      if (pseudo.length < 3 || pseudo.length > 20) {
        throw new Error('Le pseudo doit faire entre 3 et 20 caractères.');
      }
      if (
        users.some(
          (candidate) =>
            candidate.id !== user.id &&
            normalizePseudo(candidate.pseudo) === normalizePseudo(pseudo),
        )
      ) {
        throw new Error('Ce pseudo est déjà pris.');
      }
      user.pseudo = pseudo;
    }

    if (changes.email !== undefined) {
      const email = changes.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Adresse email invalide.');
      }
      if (users.some((candidate) => candidate.id !== user.id && candidate.email === email)) {
        throw new Error('Un compte existe déjà avec cet email.');
      }
      user.email = email;
    }

    if (changes.avatar !== undefined) {
      user.avatar = changes.avatar;
    }

    saveUser(user);
    return toUser(user);
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await delay();
    const user = requireSession();
    const currentHash = await hashPassword(currentPassword, user.salt);
    if (currentHash !== user.passwordHash) {
      throw new Error('Mot de passe actuel incorrect.');
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`Le nouveau mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);
    }
    user.passwordHash = await hashPassword(newPassword, user.salt);
    saveUser(user);
  },

  async getBalance(): Promise<number> {
    const user = requireSession();
    return user.balance;
  },

  async getMatches(): Promise<Match[]> {
    ensureSeeded();
    await delay();
    return [...db.getMatches()].sort(
      (a, b) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime(),
    );
  },

  async getMatch(id: string): Promise<Match | null> {
    ensureSeeded();
    await delay(150);
    return db.getMatches().find((match) => match.id === id) ?? null;
  },

  async placeBet(input: PlaceBetInput): Promise<Bet> {
    await delay();
    const user = requireSession();
    const match = db.getMatches().find((candidate) => candidate.id === input.matchId);

    if (!match) {
      throw new Error('Match introuvable.');
    }
    if (match.status !== 'scheduled') {
      throw new Error('Les paris sont fermés pour ce match.');
    }
    if (!Number.isFinite(input.stake) || input.stake <= 0) {
      throw new Error('La mise doit être un montant positif.');
    }
    const stake = Math.floor(input.stake);
    if (stake > user.balance) {
      throw new Error('Solde insuffisant pour cette mise.');
    }

    // Les cotes et libellés sont résolus côté « serveur » : impossible de les falsifier.
    let odds: number;
    let selectionLabel: string;
    if (input.type === 'result') {
      if (input.selection === 'home') {
        odds = match.odds.home;
        selectionLabel = `Victoire ${match.homeTeam}`;
      } else if (input.selection === 'draw') {
        odds = match.odds.draw;
        selectionLabel = 'Match nul';
      } else if (input.selection === 'away') {
        odds = match.odds.away;
        selectionLabel = `Victoire ${match.awayTeam}`;
      } else {
        throw new Error('Sélection invalide.');
      }
    } else {
      const player = match.players.find((candidate) => candidate.id === input.selection);
      if (!player) {
        throw new Error('Joueur introuvable pour ce match.');
      }
      odds = player.scorerOdds;
      selectionLabel = `${player.name} buteur`;
    }

    const bet: StoredBet = {
      id: uid('bet'),
      userId: user.id,
      matchId: match.id,
      matchLabel: `${match.homeTeam} — ${match.awayTeam}`,
      type: input.type,
      selection: input.selection,
      selectionLabel,
      odds,
      stake,
      potentialWin: Math.round(stake * odds),
      status: 'pending',
      placedAt: new Date().toISOString(),
    };

    user.balance -= stake;
    user.stats.betsPlaced += 1;
    saveUser(user);
    db.saveBets([bet, ...db.getBets()]);
    emitBalanceUpdate(user.balance);

    return toBet(bet);
  },

  async getMyBets(): Promise<Bet[]> {
    await delay();
    const user = requireSession();
    return db
      .getBets()
      .filter((bet) => bet.userId === user.id)
      .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime())
      .map(toBet);
  },

  async searchUsers(query: string): Promise<PublicUser[]> {
    await delay(150);
    const user = requireSession();
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) {
      return [];
    }
    return db
      .getUsers()
      .filter(
        (candidate) =>
          candidate.id !== user.id && candidate.pseudo.toLowerCase().includes(needle),
      )
      .slice(0, 10)
      .map(toPublicUser);
  },

  async getFriends(): Promise<PublicUser[]> {
    await delay(150);
    const user = requireSession();
    const users = db.getUsers();
    return db
      .getFriendships()
      .filter((friendship) => friendship.a === user.id || friendship.b === user.id)
      .map((friendship) => (friendship.a === user.id ? friendship.b : friendship.a))
      .map((friendId) => users.find((candidate) => candidate.id === friendId))
      .filter((friend): friend is StoredUser => friend !== undefined)
      .map(toPublicUser);
  },

  async getFriendRequests(): Promise<FriendRequest[]> {
    await delay(150);
    const user = requireSession();
    const users = db.getUsers();
    return db
      .getRequests()
      .filter((request) => request.toId === user.id)
      .map((request) => {
        const from = users.find((candidate) => candidate.id === request.fromId);
        return from
          ? { id: request.id, from: toPublicUser(from), createdAt: request.createdAt }
          : null;
      })
      .filter((request): request is FriendRequest => request !== null);
  },

  async sendFriendRequest(userId: string): Promise<void> {
    await delay();
    const user = requireSession();
    const target = db.getUsers().find((candidate) => candidate.id === userId);

    if (!target) {
      throw new Error('Utilisateur introuvable.');
    }
    if (target.id === user.id) {
      throw new Error('Vous ne pouvez pas vous ajouter vous-même.');
    }
    if (areFriends(user.id, target.id)) {
      throw new Error('Vous êtes déjà amis.');
    }
    const requests = db.getRequests();
    if (
      requests.some(
        (request) =>
          (request.fromId === user.id && request.toId === target.id) ||
          (request.fromId === target.id && request.toId === user.id),
      )
    ) {
      throw new Error('Une demande est déjà en attente entre vous.');
    }

    if (target.isBot) {
      // Les joueurs de démo acceptent immédiatement : l'amitié est créée directement.
      db.saveFriendships([...db.getFriendships(), { a: user.id, b: target.id }]);
      return;
    }

    db.saveRequests([
      ...requests,
      { id: uid('req'), fromId: user.id, toId: target.id, createdAt: new Date().toISOString() },
    ]);
  },

  async respondToFriendRequest(requestId: string, accept: boolean): Promise<void> {
    await delay();
    const user = requireSession();
    const requests = db.getRequests();
    const request = requests.find(
      (candidate) => candidate.id === requestId && candidate.toId === user.id,
    );
    if (!request) {
      throw new Error('Demande introuvable.');
    }
    if (accept && !areFriends(request.fromId, request.toId)) {
      db.saveFriendships([...db.getFriendships(), { a: request.fromId, b: request.toId }]);
    }
    db.saveRequests(requests.filter((candidate) => candidate.id !== requestId));
  },

  async removeFriend(friendId: string): Promise<void> {
    await delay();
    const user = requireSession();
    db.saveFriendships(
      db
        .getFriendships()
        .filter(
          (friendship) =>
            !(
              (friendship.a === user.id && friendship.b === friendId) ||
              (friendship.a === friendId && friendship.b === user.id)
            ),
        ),
    );
  },

  async getLeaderboard(): Promise<PublicUser[]> {
    const user = requireSession();
    const friends = await this.getFriends();
    return [toPublicUser(user), ...friends].sort((a, b) => b.balance - a.balance);
  },

  async simulateSettleBet(betId: string): Promise<Bet> {
    await delay(400);
    const user = requireSession();
    const bets = db.getBets();
    const bet = bets.find((candidate) => candidate.id === betId && candidate.userId === user.id);

    if (!bet) {
      throw new Error('Pari introuvable.');
    }
    if (bet.status !== 'pending') {
      throw new Error('Ce pari est déjà réglé.');
    }

    // Probabilité de gain dérivée de la cote (bornée pour rester amusant).
    const winProbability = Math.min(0.85, Math.max(0.1, 1 / bet.odds));
    const won = Math.random() < winProbability;

    bet.status = won ? 'won' : 'lost';
    bet.settledAt = new Date().toISOString();
    db.saveBets(bets);

    if (won) {
      user.balance += bet.potentialWin;
      user.stats.betsWon += 1;
      user.stats.totalWinnings += bet.potentialWin - bet.stake;
    } else {
      user.stats.betsLost += 1;
    }
    saveUser(user);
    emitBalanceUpdate(user.balance);

    return toBet(bet);
  },
};
