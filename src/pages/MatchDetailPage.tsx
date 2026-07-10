import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { BetModal, type BetSelection } from '../components/BetModal';
import { MatchImage } from '../components/MatchImage';
import { PageLoader } from '../components/Spinner';
import type { Match, Player } from '../types';
import { formatKickoff, formatOdds } from '../utils/format';

type ResultSelection = 'home' | 'draw' | 'away';

export function MatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [match, setMatch] = useState<Match | null | undefined>(undefined);
  const [betSelection, setBetSelection] = useState<BetSelection | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!id) {
      setMatch(null);
      return;
    }
    api
      .getMatch(id)
      .then((loaded) => {
        if (!cancelled) setMatch(loaded);
      })
      .catch(() => {
        if (!cancelled) setMatch(null);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (match === undefined) return <PageLoader />;

  if (match === null) {
    return (
      <div className="empty-state">
        <p>Ce match est introuvable.</p>
        <Link to="/" className="btn btn-primary">
          Retour aux matchs
        </Link>
      </div>
    );
  }

  const isOpen = match.status === 'scheduled';

  const openResultBet = (selection: ResultSelection) => {
    const labels: Record<ResultSelection, string> = {
      home: `Victoire ${match.homeTeam}`,
      draw: 'Match nul',
      away: `Victoire ${match.awayTeam}`,
    };
    setBetSelection({
      match,
      type: 'result',
      selection,
      selectionLabel: labels[selection],
      odds: match.odds[selection],
    });
  };

  const openScorerBet = (player: Player) => {
    setBetSelection({
      match,
      type: 'scorer',
      selection: player.id,
      selectionLabel: `${player.name} buteur`,
      odds: player.scorerOdds,
    });
  };

  const homePlayers = match.players.filter((player) => player.side === 'home');
  const awayPlayers = match.players.filter((player) => player.side === 'away');

  return (
    <>
      <Link to="/" className="back-link">
        ← Tous les matchs
      </Link>

      <section className="match-detail-header">
        <div className="match-detail-media">
          <MatchImage match={match} />
        </div>
        <div className="match-detail-info">
          <span className="match-card-competition">
            {match.competition} · Journée {match.matchday}
          </span>
          <h1>
            {match.homeTeam} <span className="match-card-sep">vs</span> {match.awayTeam}
          </h1>
          <p className="match-card-kickoff">
            {match.status === 'finished' ? 'Terminé · ' : 'Coup d’envoi : '}
            {formatKickoff(match.kickoff)}
          </p>
          {match.status === 'finished' && match.score && (
            <p className="match-detail-score">
              {match.score.home} — {match.score.away}
            </p>
          )}
        </div>
      </section>

      {isOpen && (
        <section className="card section">
          <h2>Résultat du match (1&nbsp;N&nbsp;2)</h2>
          <div className="odds-row odds-row-lg">
            <button type="button" className="odds-btn" onClick={() => openResultBet('home')}>
              <span className="odds-label">{match.homeTeam}</span>
              <span className="odds-value">{formatOdds(match.odds.home)}</span>
            </button>
            <button type="button" className="odds-btn" onClick={() => openResultBet('draw')}>
              <span className="odds-label">Nul</span>
              <span className="odds-value">{formatOdds(match.odds.draw)}</span>
            </button>
            <button type="button" className="odds-btn" onClick={() => openResultBet('away')}>
              <span className="odds-label">{match.awayTeam}</span>
              <span className="odds-value">{formatOdds(match.odds.away)}</span>
            </button>
          </div>
        </section>
      )}

      {isOpen && match.players.length > 0 && (
        <section className="card section">
          <h2>Buteur du match</h2>
          <p className="section-hint">
            Pariez sur un joueur qui marquera pendant le match — données fournies par l'API
            Ligue&nbsp;1.
          </p>
          <div className="scorer-columns">
            {[
              { title: match.homeTeam, players: homePlayers },
              { title: match.awayTeam, players: awayPlayers },
            ].map(({ title, players }) => (
              <div key={title} className="scorer-column">
                <h3>{title}</h3>
                {players.map((player) => (
                  <button
                    key={player.id}
                    type="button"
                    className="scorer-btn"
                    onClick={() => openScorerBet(player)}
                  >
                    <span>{player.name}</span>
                    <span className="odds-value">{formatOdds(player.scorerOdds)}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {match.status === 'finished' && (
        <section className="card section">
          <h2>Buteurs du match</h2>
          {match.scorers && match.scorers.length > 0 ? (
            <ul className="scorer-list">
              {match.scorers.map((scorer, index) => (
                <li key={`${scorer.playerId}-${index}`}>
                  ⚽ {scorer.name} <span className="scorer-minute">{scorer.minute}′</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="section-hint">Aucun but dans ce match.</p>
          )}
        </section>
      )}

      {betSelection && <BetModal bet={betSelection} onClose={() => setBetSelection(null)} />}
    </>
  );
}
