import { useEffect, useState } from 'react';
import { api } from '../api';
import { BetModal, type BetSelection } from '../components/BetModal';
import { MatchCard, type ResultSelection } from '../components/MatchCard';
import { PageLoader } from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import type { Match } from '../types';

type Tab = 'upcoming' | 'finished';

const RESULT_LABELS: Record<ResultSelection, (match: Match) => string> = {
  home: (match) => `Victoire ${match.homeTeam}`,
  draw: () => 'Match nul',
  away: (match) => `Victoire ${match.awayTeam}`,
};

export function HomePage() {
  const { showToast } = useToast();
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [tab, setTab] = useState<Tab>('upcoming');
  const [betSelection, setBetSelection] = useState<BetSelection | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getMatches()
      .then((loaded) => {
        if (!cancelled) setMatches(loaded);
      })
      .catch(() => {
        if (!cancelled) {
          setMatches([]);
          showToast('Impossible de charger les matchs.', 'error');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  if (!matches) return <PageLoader />;

  const upcoming = matches.filter((match) => match.status !== 'finished');
  const finished = matches
    .filter((match) => match.status === 'finished')
    .sort((a, b) => new Date(b.kickoff).getTime() - new Date(a.kickoff).getTime());
  const visible = tab === 'upcoming' ? upcoming : finished;

  const openBetModal = (match: Match, selection: ResultSelection) => {
    setBetSelection({
      match,
      type: 'result',
      selection,
      selectionLabel: RESULT_LABELS[selection](match),
      odds: match.odds[selection],
    });
  };

  return (
    <>
      <section className="hero">
        <h1>
          Pariez sur la <em>Ligue&nbsp;1</em>, défiez vos amis
        </h1>
        <p>
          Placez vos VirtuaCoins sur le résultat des matchs ou sur les buteurs, et grimpez sur le
          podium de votre groupe d'amis.
        </p>
      </section>

      <div className="tabs" role="tablist" aria-label="Filtrer les matchs">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'upcoming'}
          className={`tab${tab === 'upcoming' ? ' tab-active' : ''}`}
          onClick={() => setTab('upcoming')}
        >
          À venir ({upcoming.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'finished'}
          className={`tab${tab === 'finished' ? ' tab-active' : ''}`}
          onClick={() => setTab('finished')}
        >
          Terminés ({finished.length})
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="empty-state">
          {tab === 'upcoming'
            ? 'Aucun match programmé pour le moment. Revenez bientôt !'
            : 'Aucun match terminé pour le moment.'}
        </p>
      ) : (
        <div className="match-grid">
          {visible.map((match) => (
            <MatchCard key={match.id} match={match} onBet={openBetModal} />
          ))}
        </div>
      )}

      {betSelection && (
        <BetModal bet={betSelection} onClose={() => setBetSelection(null)} />
      )}
    </>
  );
}
