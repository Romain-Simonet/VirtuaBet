import { Link } from 'react-router-dom';
import type { Match } from '../types';
import { formatKickoff, formatOdds, impliedPct } from '../utils/format';
import { useBetSlip } from '../context/BetSlipContext';
import { resultSelection } from '../utils/selections';
import { Flag } from './Flag';

interface MatchCardProps {
  match: Match;
}

const RESULT_KEYS = ['home', 'draw', 'away'] as const;
const RESULT_SHORT = { home: '1', draw: 'N', away: '2' } as const;

export function MatchCard({ match }: MatchCardProps) {
  const { toggle, isSelected } = useBetSlip();
  const isOpen = match.status === 'scheduled';
  const pct = isOpen ? impliedPct(match.odds) : null;

  return (
    <article className={`mcard${match.status === 'finished' ? ' mcard-finished' : ''}`}>
      <div className="mcard-top">
        <span className="mcard-comp">
          {match.competition}
          {match.stage ? ` · ${match.stage}` : match.matchday ? ` · J${match.matchday}` : ''}
        </span>
        <Link to={`/match/${match.id}`} className="mcard-more">
          + de paris
        </Link>
      </div>

      <div className="mcard-teams">
        <div className="mcard-team">
          <Flag crest={match.homeCrest} />
          <span className="mcard-team-name">{match.homeTeam}</span>
        </div>
        <div className="mcard-center">
          {match.status === 'finished' && match.score ? (
            <span className="mcard-score">
              {match.score.home}<span>–</span>{match.score.away}
            </span>
          ) : (
            <span className="mcard-time">{formatKickoff(match.kickoff)}</span>
          )}
        </div>
        <div className="mcard-team mcard-team-away">
          <Flag crest={match.awayCrest} />
          <span className="mcard-team-name">{match.awayTeam}</span>
        </div>
      </div>

      {isOpen && pct ? (
        <div className="mcard-odds">
          {RESULT_KEYS.map((key) => {
            const sel = resultSelection(match, key);
            const selected = isSelected(sel);
            return (
              <button
                key={key}
                type="button"
                className={`odds-btn odds-btn-1x2${selected ? ' selected' : ''}`}
                onClick={() => toggle(sel)}
                aria-pressed={selected}
                title={sel.selectionLabel}
              >
                <span className="odds-label">{RESULT_SHORT[key]}</span>
                <span className="odds-value">{formatOdds(sel.odds)}</span>
                <span className="odds-prob">
                  <span className="odds-prob-bar" style={{ width: `${pct[key]}%` }} />
                  <span className="odds-prob-pct">{pct[key]}%</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mcard-closed">
          {match.status === 'finished' ? 'Terminé' : 'Paris fermés'} ·{' '}
          <Link to={`/match/${match.id}`}>voir le détail</Link>
        </div>
      )}
    </article>
  );
}
