import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { PageLoader } from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import type { Bet, LegStatus } from '../types';
import { formatKickoff, formatOdds, formatVC } from '../utils/format';

type Tab = 'pending' | 'settled';

const BET_STATUS_LABELS: Record<Bet['status'], string> = {
  pending: 'En attente',
  won: 'Gagné',
  lost: 'Perdu',
};

const LEG_ICON: Record<LegStatus, string> = {
  pending: '•',
  won: '✓',
  lost: '✗',
  void: '↩',
};

/** Résultats distincts des matchs d'un coupon (score + buteurs), une fois joués. */
function matchResults(bet: Bet) {
  const seen = new Set<string>();
  const out = [];
  for (const leg of bet.legs) {
    if (leg.matchScore && !seen.has(leg.matchId)) {
      seen.add(leg.matchId);
      out.push({
        matchId: leg.matchId,
        label: leg.matchLabel,
        score: leg.matchScore,
        scorers: leg.matchScorers ?? [],
      });
    }
  }
  return out;
}

export function MyBetsPage() {
  const { showToast } = useToast();
  const [bets, setBets] = useState<Bet[] | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<Tab>('pending');

  const loadBets = useCallback(async () => {
    try {
      setBets(await api.getMyBets());
      setError(false);
    } catch {
      setError(true);
      showToast('Impossible de charger vos paris.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadBets();
  }, [loadBets]);

  if (error && !bets) {
    return (
      <div className="empty-state">
        <p>Impossible de charger vos paris.</p>
        <button type="button" className="btn btn-primary" onClick={loadBets}>
          Réessayer
        </button>
      </div>
    );
  }
  if (!bets) return <PageLoader />;

  const pending = bets.filter((b) => b.status === 'pending');
  const settled = bets.filter((b) => b.status !== 'pending');
  const visible = tab === 'pending' ? pending : settled;

  return (
    <>
      <h1 className="page-title">Mes paris</h1>

      <div className="tabs" role="tablist" aria-label="Filtrer les paris">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pending'}
          className={`tab${tab === 'pending' ? ' tab-active' : ''}`}
          onClick={() => setTab('pending')}
        >
          En cours ({pending.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'settled'}
          className={`tab${tab === 'settled' ? ' tab-active' : ''}`}
          onClick={() => setTab('settled')}
        >
          Historique ({settled.length})
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="empty-state">
          {tab === 'pending'
            ? 'Aucun pari en cours. Direction la page Matchs pour composer un coupon !'
            : 'Aucun pari réglé pour le moment.'}
        </p>
      ) : (
        <div className="bet-list">
          {visible.map((bet) => (
            <article key={bet.id} className={`coupon coupon-${bet.status}`}>
              <div className="coupon-head">
                <span className={`coupon-type coupon-type-${bet.type}`}>
                  {bet.type === 'combo' ? `Combiné ${bet.legs.length}` : 'Simple'}
                </span>
                <span className="coupon-date">Placé le {formatKickoff(bet.placedAt)}</span>
                <span className={`status-chip status-${bet.status}`}>
                  {BET_STATUS_LABELS[bet.status]}
                </span>
              </div>

              <ul className="coupon-legs">
                {bet.legs.map((leg, i) => (
                  <li key={i} className={`coupon-leg leg-${leg.status}`}>
                    <span className="leg-icon" aria-hidden="true">
                      {LEG_ICON[leg.status]}
                    </span>
                    <span className="leg-body">
                      <span className="leg-match">{leg.matchLabel}</span>
                      <span className="leg-sel">{leg.selectionLabel}</span>
                    </span>
                    <span className="leg-odds">{formatOdds(leg.odds)}</span>
                  </li>
                ))}
              </ul>

              {matchResults(bet).length > 0 && (
                <div className="coupon-results">
                  {matchResults(bet).map((r) => (
                    <div key={r.matchId} className="coupon-result">
                      <span className="coupon-result-score">
                        {r.label} · <strong>{r.score.home} – {r.score.away}</strong>
                      </span>
                      {r.scorers.length > 0 && (
                        <span className="coupon-result-scorers">
                          ⚽ {r.scorers.map((s) => `${s.name} ${s.minute}'`).join(', ')}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="coupon-foot">
                <div>
                  <span className="bet-card-figure-label">Mise</span>
                  <span>{formatVC(bet.stake)}</span>
                </div>
                {bet.type === 'combo' && (
                  <div>
                    <span className="bet-card-figure-label">Cote</span>
                    <span>{formatOdds(bet.totalOdds)}</span>
                  </div>
                )}
                <div>
                  <span className="bet-card-figure-label">
                    {bet.status === 'won' ? 'Gain' : 'Gain potentiel'}
                  </span>
                  <span className={bet.status === 'won' ? 'text-win' : undefined}>
                    {formatVC(bet.potentialWin)}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
