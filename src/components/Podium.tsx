import type { PublicUser } from '../types';
import { formatVC } from '../utils/format';
import { Avatar } from './Avatar';

interface PodiumProps {
  /** Classement déjà trié (1er en premier). */
  entries: PublicUser[];
  currentUserId: string;
}

const MEDALS = ['🥇', '🥈', '🥉'];

/** Podium visuel des trois premiers du classement entre amis. */
export function Podium({ entries, currentUserId }: PodiumProps) {
  const [first, second, third] = entries;
  // Ordre d'affichage classique d'un podium : 2e — 1er — 3e.
  const steps = [
    { user: second, rank: 2 },
    { user: first, rank: 1 },
    { user: third, rank: 3 },
  ];

  return (
    <div className="podium" role="img" aria-label="Podium du classement entre amis">
      {steps.map(({ user, rank }) =>
        user ? (
          <div key={user.id} className={`podium-step podium-rank-${rank}`}>
            <Avatar avatar={user.avatar} size="lg" />
            <span className="podium-pseudo">
              {user.pseudo}
              {user.id === currentUserId && <em> (vous)</em>}
            </span>
            <span className="podium-balance">{formatVC(user.balance)}</span>
            <div className="podium-block">
              <span className="podium-medal" aria-hidden="true">
                {MEDALS[rank - 1]}
              </span>
            </div>
          </div>
        ) : (
          <div key={`empty-${rank}`} className={`podium-step podium-rank-${rank} podium-empty`}>
            <span className="podium-pseudo podium-placeholder">Place libre</span>
            <div className="podium-block">
              <span className="podium-medal" aria-hidden="true">
                {MEDALS[rank - 1]}
              </span>
            </div>
          </div>
        ),
      )}
    </div>
  );
}
