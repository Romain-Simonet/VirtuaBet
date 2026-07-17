import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { BetSlip } from '../components/BetSlip';
import { Flag } from '../components/Flag';
import { OddsButton } from '../components/OddsButton';
import { PageLoader } from '../components/Spinner';
import type { Match } from '../types';
import { formatKickoff } from '../utils/format';
import {
  bttsSelection,
  doubleChanceSelection,
  overUnderSelection,
  resultSelection,
  scorerSelection,
} from '../utils/selections';

export function MatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [match, setMatch] = useState<Match | null | undefined>(undefined);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    if (!id) return;
    let cancelled = false;
    setError(false);
    api
      .getMatch(id)
      .then((loaded) => !cancelled && setMatch(loaded))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(load, [load]);

  if (error) {
    return (
      <div className="empty-state">
        <p>Impossible de charger ce match.</p>
        <button type="button" className="btn btn-primary" onClick={load}>
          Réessayer
        </button>
      </div>
    );
  }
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
  const line = match.markets?.overUnder.line ?? 2.5;
  const homePlayers = match.players.filter((p) => p.side === 'home');
  const awayPlayers = match.players.filter((p) => p.side === 'away');

  return (
    <div className="matches-layout">
      <div className="matches-main">
        <Link to="/" className="back-link">
          ← Tous les matchs
        </Link>

        <section className="detail-header">
          <span className="mcard-comp">
            {match.competition}
            {match.stage ? ` · ${match.stage}` : match.matchday ? ` · Journée ${match.matchday}` : ''}
          </span>
          <div className="detail-teams">
            <div className="detail-team">
              <Flag crest={match.homeCrest} />
              <span>{match.homeTeam}</span>
            </div>
            <div className="detail-center">
              {match.status === 'finished' && match.score ? (
                <span className="detail-score">
                  {match.score.home}<span>–</span>{match.score.away}
                </span>
              ) : (
                <span className="detail-time">{formatKickoff(match.kickoff)}</span>
              )}
            </div>
            <div className="detail-team detail-team-away">
              <Flag crest={match.awayCrest} />
              <span>{match.awayTeam}</span>
            </div>
          </div>
        </section>

        {isOpen && match.markets && (
          <>
            <section className="card section market">
              <h2>Résultat (1 N 2)</h2>
              <div className="odds-row odds-row-3">
                <OddsButton selection={resultSelection(match, 'home')} label={match.homeTeam} />
                <OddsButton selection={resultSelection(match, 'draw')} label="Match nul" />
                <OddsButton selection={resultSelection(match, 'away')} label={match.awayTeam} />
              </div>
            </section>

            <section className="card section market">
              <h2>Double chance</h2>
              <div className="odds-row odds-row-3">
                <OddsButton selection={doubleChanceSelection(match, '1x')} label={`${match.homeTeam} ou nul`} />
                <OddsButton selection={doubleChanceSelection(match, '12')} label="Pas de nul" />
                <OddsButton selection={doubleChanceSelection(match, 'x2')} label={`Nul ou ${match.awayTeam}`} />
              </div>
            </section>

            <section className="card section market">
              <h2>Total de buts</h2>
              <div className="odds-row odds-row-2">
                <OddsButton selection={overUnderSelection(match, 'over')} label={`Plus de ${line}`} />
                <OddsButton selection={overUnderSelection(match, 'under')} label={`Moins de ${line}`} />
              </div>
            </section>

            <section className="card section market">
              <h2>Les deux équipes marquent</h2>
              <div className="odds-row odds-row-2">
                <OddsButton selection={bttsSelection(match, 'yes')} label="Oui" />
                <OddsButton selection={bttsSelection(match, 'no')} label="Non" />
              </div>
            </section>

            {match.players.length > 0 && (
              <section className="card section market">
                <h2>⚽ Buteur du match</h2>
                <p className="section-hint">
                  Pariez sur un ou plusieurs joueurs qui marqueront. Cumulez-les dans votre coupon.
                </p>
                <div className="scorer-columns">
                  {[
                    { title: match.homeTeam, crest: match.homeCrest, players: homePlayers },
                    { title: match.awayTeam, crest: match.awayCrest, players: awayPlayers },
                  ].map(({ title, crest, players }) => (
                    <div key={title} className="scorer-column">
                      <h3 className="scorer-team">
                        <Flag crest={crest} />
                        {title}
                      </h3>
                      {players.map((player) => (
                        <OddsButton
                          key={player.id}
                          variant="row"
                          selection={scorerSelection(match, player)}
                          label={player.name}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {match.status === 'finished' && (
          <section className="card section">
            <h2>Buteurs</h2>
            {match.scorers && match.scorers.length > 0 ? (
              <ul className="scorer-list">
                {match.scorers.map((scorer, index) => (
                  <li key={`${scorer.playerId}-${index}`}>
                    ⚽ {scorer.name} <span className="scorer-minute">{scorer.minute}′</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="section-hint">Aucun but, ou buteurs non communiqués.</p>
            )}
          </section>
        )}
      </div>

      <div className="matches-side">
        <BetSlip />
      </div>
    </div>
  );
}
