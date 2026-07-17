import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface DemoStatus {
  total: number;
  pending: number;
}

/**
 * Bandeau de démonstration : lance la « simulation » (révèle les vrais résultats
 * des matchs CDM 2026 pré-enregistrés et règle les paris), ou réinitialise pour
 * rejouer. Ne s'affiche que s'il existe des matchs de démo.
 */
export function DemoBanner({ onChange }: { onChange: () => void }) {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const [status, setStatus] = useState<DemoStatus | null>(null);
  const [busy, setBusy] = useState(false);

  const loadStatus = useCallback(() => {
    api.getDemoStatus().then(setStatus).catch(() => setStatus(null));
  }, []);
  useEffect(loadStatus, [loadStatus]);

  if (!status || status.total === 0) return null;

  const run = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await action();
      await refreshUser();
      loadStatus();
      onChange();
      showToast(message, 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Action impossible.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="demo-banner">
      <div className="demo-banner-text">
        <strong>🎬 Simulation Coupe du Monde 2026</strong>
        <span>
          {status.pending > 0
            ? `${status.pending} matchs à venir — composez vos combinés, puis révélez les vrais résultats.`
            : 'Résultats révélés et paris réglés. Réinitialisez pour rejouer.'}
        </span>
      </div>
      <div className="demo-banner-actions">
        {status.pending > 0 ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={busy}
            onClick={() => run(() => api.simulateDemo(), 'Résultats révélés — paris réglés !')}
          >
            {busy ? 'Simulation…' : '▶ Lancer la simulation'}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={busy}
            onClick={() => run(() => api.resetDemo(), 'Matchs réinitialisés.')}
          >
            {busy ? '…' : '↺ Réinitialiser'}
          </button>
        )}
      </div>
    </div>
  );
}
