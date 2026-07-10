import { useCallback, useEffect, useState } from 'react';
import { api, isMockMode } from '../api';
import { PageLoader } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Bet } from '../types';
import { formatKickoff, formatOdds, formatVC } from '../utils/format';

type Tab = 'pending' | 'settled';

const STATUS_LABELS: Record<Bet['status'], string> = {
  pending: 'En attente',
  won: 'Gagné',
  lost: 'Perdu',
};

export function MyBetsPage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const [bets, setBets] = useState<Bet[] | null>(null);
  const [tab, setTab] = useState<Tab>('pending');
  const [settlingId, setSettlingId] = useState<string | null>(null);

  const loadBets = useCallback(async () => {
    try {
      setBets(await api.getMyBets());
    } catch {
      setBets([]);
      showToast('Impossible de charger vos paris.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadBets();
  }, [loadBets]);

  if (!bets) return <PageLoader />;

  const pending = bets.filter((bet) => bet.status === 'pending');
  const settled = bets.filter((bet) => bet.status !== 'pending');
  const visible = tab === 'pending' ? pending : settled;

  const simulateSettle = async (bet: Bet) => {
    if (!api.simulateSettleBet) return;
    setSettlingId(bet.id);
    try {
      const settledBet = await api.simulateSettleBet(bet.id);
      if (settledBet.status === 'won') {
        showToast(`🎉 Pari gagné ! +${formatVC(settledBet.potentialWin)}`, 'success');
      } else {
        showToast('Pari perdu… ça ira mieux au prochain match !', 'info');
      }
      await Promise.all([loadBets(), refreshUser()]);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Erreur lors de la simulation.', 'error');
    } finally {
      setSettlingId(null);
    }
  };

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

      {isMockMode && tab === 'pending' && pending.length > 0 && (
        <p className="demo-hint">
          🧪 Mode démo : utilisez « Simuler le résultat » pour voir votre solde évoluer en temps
          réel. Avec votre backend, les paris seront réglés automatiquement après chaque match.
        </p>
      )}

      {visible.length === 0 ? (
        <p className="empty-state">
          {tab === 'pending'
            ? 'Aucun pari en cours. Rendez-vous sur la page Matchs pour vous lancer !'
            : 'Aucun pari réglé pour le moment.'}
        </p>
      ) : (
        <div className="bet-list">
          {visible.map((bet) => (
            <article key={bet.id} className={`bet-card bet-card-${bet.status}`}>
              <div className="bet-card-main">
                <div className="bet-card-match">{bet.matchLabel}</div>
                <div className="bet-card-selection">
                  {bet.selectionLabel}
                  <span className="bet-summary-odds">cote {formatOdds(bet.odds)}</span>
                </div>
                <div className="bet-card-date">Placé le {formatKickoff(bet.placedAt)}</div>
              </div>
              <div className="bet-card-figures">
                <div>
                  <span className="bet-card-figure-label">Mise</span>
                  <span>{formatVC(bet.stake)}</span>
                </div>
                <div>
                  <span className="bet-card-figure-label">
                    {bet.status === 'won' ? 'Gain' : 'Gain potentiel'}
                  </span>
                  <span className={bet.status === 'won' ? 'text-win' : undefined}>
                    {formatVC(bet.potentialWin)}
                  </span>
                </div>
                <span className={`status-chip status-${bet.status}`}>
                  {STATUS_LABELS[bet.status]}
                </span>
                {isMockMode && bet.status === 'pending' && api.simulateSettleBet && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => simulateSettle(bet)}
                    disabled={settlingId === bet.id}
                  >
                    {settlingId === bet.id ? 'Tirage…' : '🧪 Simuler le résultat'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
