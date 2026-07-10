import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { BetType, Match } from '../types';
import { formatOdds, formatVC } from '../utils/format';

export interface BetSelection {
  match: Match;
  type: BetType;
  /** 'home' | 'draw' | 'away' ou id d'un joueur pour un pari buteur. */
  selection: string;
  selectionLabel: string;
  odds: number;
}

interface BetModalProps {
  bet: BetSelection;
  onClose(): void;
  /** Appelé après un pari placé avec succès. */
  onPlaced?(): void;
}

const QUICK_STAKES = [10, 50, 100];

export function BetModal({ bet, onClose, onPlaced }: BetModalProps) {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [stakeInput, setStakeInput] = useState('50');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const balance = user?.balance ?? 0;
  const stake = Math.floor(Number(stakeInput));
  const stakeValid = Number.isFinite(stake) && stake > 0 && stake <= balance;
  const potentialWin = stakeValid ? Math.round(stake * bet.odds) : 0;

  // Fermeture avec la touche Échap.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!stakeValid) {
      setError(
        stake > balance ? 'Solde insuffisant pour cette mise.' : 'Saisissez une mise valide.',
      );
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.placeBet({
        matchId: bet.match.id,
        type: bet.type,
        selection: bet.selection,
        stake,
      });
      await refreshUser();
      showToast(`Pari placé : ${bet.selectionLabel} (${formatVC(stake)})`, 'success');
      onPlaced?.();
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Une erreur est survenue.');
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Placer un pari"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Placer un pari</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fermer">
            ✕
          </button>
        </div>

        <div className="bet-summary">
          <div className="bet-summary-match">
            {bet.match.homeTeam} — {bet.match.awayTeam}
          </div>
          <div className="bet-summary-selection">
            {bet.selectionLabel}
            <span className="bet-summary-odds">cote {formatOdds(bet.odds)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Votre mise (solde : {formatVC(balance)})</span>
            <input
              type="number"
              min="1"
              step="1"
              max={balance}
              value={stakeInput}
              onChange={(event) => setStakeInput(event.target.value)}
              autoFocus
              required
            />
          </label>

          <div className="quick-stakes">
            {QUICK_STAKES.map((amount) => (
              <button
                key={amount}
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setStakeInput(String(Math.min(amount, balance)))}
              >
                {amount}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setStakeInput(String(balance))}
            >
              Tout
            </button>
          </div>

          <div className="bet-potential">
            Gain potentiel : <strong>{stakeValid ? formatVC(potentialWin) : '—'}</strong>
          </div>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Validation…' : 'Valider le pari'}
          </button>
        </form>
      </div>
    </div>
  );
}
