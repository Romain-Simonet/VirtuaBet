import { Link } from 'react-router-dom';
import type { Match } from '../types';
import { formatKickoff, formatOdds } from '../utils/format';
import { MatchImage } from './MatchImage';

export type ResultSelection = 'home' | 'draw' | 'away';

interface MatchCardProps {
  match: Match;
  /** Ouvre la modale de pari ; absent = carte en lecture seule. */
  onBet?: (match: Match, selection: ResultSelection) => void;
}

export function MatchCard({ match, onBet }: MatchCardProps) {
  const isOpen = match.status === 'scheduled';

  return (
    <article className="match-card">
      <Link to={`/match/${match.id}`} className="match-card-media" aria-label="Voir le détail du match">
        <MatchImage match={match} />
        <span className="match-card-competition">
          {match.competition} · J{match.matchday}
        </span>
        {match.status === 'finished' && match.score && (
          <span className="match-card-score">
            {match.score.home} — {match.score.away}
          </span>
        )}
      </Link>

      <div className="match-card-body">
        <div className="match-card-teams">
          <span>{match.homeTeam}</span>
          <span className="match-card-sep">vs</span>
          <span>{match.awayTeam}</span>
        </div>
        <div className="match-card-kickoff">
          {match.status === 'finished' && <span className="match-card-finished">Terminé · </span>}
          {formatKickoff(match.kickoff)}
        </div>

        {isOpen ? (
          <div className="odds-row">
            <button
              type="button"
              className="odds-btn"
              onClick={() => onBet?.(match, 'home')}
              title={`Victoire ${match.homeTeam}`}
            >
              <span className="odds-label">1</span>
              <span className="odds-value">{formatOdds(match.odds.home)}</span>
            </button>
            <button
              type="button"
              className="odds-btn"
              onClick={() => onBet?.(match, 'draw')}
              title="Match nul"
            >
              <span className="odds-label">N</span>
              <span className="odds-value">{formatOdds(match.odds.draw)}</span>
            </button>
            <button
              type="button"
              className="odds-btn"
              onClick={() => onBet?.(match, 'away')}
              title={`Victoire ${match.awayTeam}`}
            >
              <span className="odds-label">2</span>
              <span className="odds-value">{formatOdds(match.odds.away)}</span>
            </button>
          </div>
        ) : (
          <Link to={`/match/${match.id}`} className="btn btn-ghost btn-sm match-card-detail-link">
            Voir le détail et les buteurs
          </Link>
        )}
      </div>
    </article>
  );
}
