import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../api';
import { Avatar } from '../components/Avatar';
import { Podium } from '../components/Podium';
import { PageLoader } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { FriendRequest, PublicUser } from '../types';
import { formatVC } from '../utils/format';

export function FriendsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [friends, setFriends] = useState<PublicUser[] | null>(null);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());
  const [leaderboard, setLeaderboard] = useState<PublicUser[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PublicUser[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [loadedFriends, loadedRequests, loadedSent, loadedLeaderboard] = await Promise.all([
        api.getFriends(),
        api.getFriendRequests(),
        api.getSentRequests(),
        api.getLeaderboard(),
      ]);
      setFriends(loadedFriends);
      setRequests(loadedRequests);
      setSentIds(new Set(loadedSent.map((u) => u.id)));
      setLeaderboard(loadedLeaderboard);
    } catch {
      setFriends([]);
      showToast('Impossible de charger vos amis.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (!user || !friends) return <PageLoader />;

  const friendIds = new Set(friends.map((friend) => friend.id));

  const handleSearch = async (event: FormEvent) => {
    event.preventDefault();
    if (searchQuery.trim().length < 2) {
      showToast('Saisissez au moins 2 caractères.', 'info');
      return;
    }
    setSearching(true);
    try {
      setSearchResults(await api.searchUsers(searchQuery));
    } catch {
      showToast('Recherche impossible.', 'error');
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (target: PublicUser) => {
    setBusyId(target.id);
    try {
      await api.sendFriendRequest(target.id);
      showToast(`Demande envoyée à ${target.pseudo}.`, 'success');
      await loadAll(); // rafraîchit sentIds → le bouton passe à « Demande envoyée »
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Envoi impossible.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRespond = async (request: FriendRequest, accept: boolean) => {
    setBusyId(request.id);
    try {
      await api.respondToFriendRequest(request.id, accept);
      showToast(
        accept
          ? `${request.from.pseudo} fait maintenant partie de vos amis ! 🎉`
          : 'Demande refusée.',
        accept ? 'success' : 'info',
      );
      await loadAll();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Action impossible.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFriend = async (friend: PublicUser) => {
    setBusyId(friend.id);
    try {
      await api.removeFriend(friend.id);
      showToast(`${friend.pseudo} a été retiré de vos amis.`, 'info');
      await loadAll();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Action impossible.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <h1 className="page-title">Amis &amp; podium</h1>

      <section className="card section">
        <h2>🏆 Podium entre amis</h2>
        {leaderboard.length <= 1 ? (
          <p className="section-hint">
            Ajoutez des amis pour lancer la compétition — le podium compare vos soldes en
            VirtuaCoins.
          </p>
        ) : (
          <>
            <Podium entries={leaderboard} currentUserId={user.id} />
            <ol className="leaderboard">
              {leaderboard.map((entry, index) => (
                <li
                  key={entry.id}
                  className={`leaderboard-row${entry.id === user.id ? ' leaderboard-me' : ''}`}
                >
                  <span className="leaderboard-rank">{index + 1}</span>
                  <Avatar avatar={entry.avatar} size="sm" />
                  <span className="leaderboard-pseudo">
                    {entry.pseudo}
                    {entry.id === user.id && <em> (vous)</em>}
                  </span>
                  <span className="leaderboard-stats">
                    {entry.betsWon} paris gagnés · gains nets {formatVC(entry.totalWinnings)}
                  </span>
                  <span className="leaderboard-balance">{formatVC(entry.balance)}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      {requests.length > 0 && (
        <section className="card section">
          <h2>📬 Demandes reçues ({requests.length})</h2>
          <ul className="friend-list">
            {requests.map((request) => (
              <li key={request.id} className="friend-row">
                <Avatar avatar={request.from.avatar} />
                <span className="friend-pseudo">{request.from.pseudo}</span>
                <div className="friend-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busyId === request.id}
                    onClick={() => handleRespond(request, true)}
                  >
                    Accepter
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busyId === request.id}
                    onClick={() => handleRespond(request, false)}
                  >
                    Refuser
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card section">
        <h2>🔎 Trouver des joueurs</h2>
        <form className="search-form" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Rechercher un pseudo…"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            aria-label="Rechercher un pseudo"
          />
          <button type="submit" className="btn btn-primary" disabled={searching}>
            {searching ? 'Recherche…' : 'Rechercher'}
          </button>
        </form>

        {searchResults !== null && (
          <ul className="friend-list">
            {searchResults.length === 0 && (
              <li className="section-hint">Aucun joueur trouvé pour cette recherche.</li>
            )}
            {searchResults.map((result) => (
              <li key={result.id} className="friend-row">
                <Avatar avatar={result.avatar} />
                <span className="friend-pseudo">{result.pseudo}</span>
                {friendIds.has(result.id) ? (
                  <span className="status-chip status-won">Déjà ami</span>
                ) : sentIds.has(result.id) ? (
                  <span className="status-chip status-pending">Demande envoyée</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busyId === result.id}
                    onClick={() => handleSendRequest(result)}
                  >
                    {busyId === result.id ? 'Envoi…' : 'Ajouter'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card section">
        <h2>👥 Mes amis ({friends.length})</h2>
        {friends.length === 0 ? (
          <p className="section-hint">
            Vous n'avez pas encore d'amis. Cherchez le pseudo d'un joueur ci-dessus et
            envoyez-lui une demande.
          </p>
        ) : (
          <ul className="friend-list">
            {friends.map((friend) => (
              <li key={friend.id} className="friend-row">
                <Avatar avatar={friend.avatar} />
                <span className="friend-pseudo">{friend.pseudo}</span>
                <span className="leaderboard-stats">{formatVC(friend.balance)}</span>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={busyId === friend.id}
                  onClick={() => handleRemoveFriend(friend)}
                >
                  Retirer
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
