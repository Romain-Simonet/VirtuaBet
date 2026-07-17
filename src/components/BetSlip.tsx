import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useBetSlip, slipKey } from '../context/BetSlipContext';
import { useToast } from '../context/ToastContext';
import { formatOdds, formatVC } from '../utils/format';

type Mode = 'simple' | 'combo';
const QUICK_STAKES = [2, 5, 10, 20];

export function BetSlip() {
  const { selections, count, remove, clear } = useBetSlip();
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<Mode>('combo');
  const [stakeInput, setStakeInput] = useState('10');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const balance = user?.balance ?? 0;
  const stake = Math.floor(Number(stakeInput));
  const stakeValid = Number.isFinite(stake) && stake >= 1;

  // Avec moins de 2 sélections, « combiné » n'a pas de sens → toujours simple.
  const effectiveMode: Mode = count >= 2 ? mode : 'simple';

  const comboOdds = selections.reduce((product, s) => product * s.odds, 1);
  const roundedComboOdds = Math.round(comboOdds * 100) / 100;

  const totalStake = effectiveMode === 'combo' ? stake : stake * count;
  const potentialWin =
    effectiveMode === 'combo'
      ? Math.floor(stake * roundedComboOdds + 1e-9)
      : selections.reduce((sum, s) => sum + Math.floor(stake * s.odds + 1e-9), 0);

  if (count === 0) {
    return (
      <aside className="bet-slip bet-slip-empty" aria-label="Coupon de paris">
        <div className="bet-slip-empty-inner">
          <span className="bet-slip-empty-icon" aria-hidden="true">🎫</span>
          <p>Votre coupon est vide.</p>
          <p className="section-hint">
            Cliquez sur une cote pour ajouter une sélection, puis composez un simple ou un combiné.
          </p>
        </div>
      </aside>
    );
  }

  const handlePlace = async () => {
    if (!stakeValid) {
      setError('Saisissez une mise valide (au moins 1 VC).');
      return;
    }
    if (totalStake > balance) {
      setError('Solde insuffisant pour cette mise.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const payloadSelections = selections.map((s) => ({
        matchId: s.matchId,
        market: s.market,
        selection: s.selection,
      }));

      if (effectiveMode === 'combo') {
        await api.placeBet({ stake, selections: payloadSelections });
      } else {
        // Un pari simple par sélection, chacun à la même mise.
        for (const sel of payloadSelections) {
          await api.placeBet({ stake, selections: [sel] });
        }
      }

      await refreshUser();
      showToast(
        effectiveMode === 'combo'
          ? `Combiné placé : ${count} sélections pour ${formatVC(stake)}`
          : `${count} pari(s) simple(s) placé(s)`,
        'success',
      );
      clear();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Le pari a échoué.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="bet-slip" aria-label="Coupon de paris">
      <header className="bet-slip-header">
        <span>{count} sélection{count > 1 ? 's' : ''}</span>
        <button type="button" className="bet-slip-clear" onClick={clear} aria-label="Vider le coupon">
          🗑
        </button>
      </header>

      <div className="bet-slip-tabs" role="tablist" aria-label="Type de coupon">
        <button
          type="button"
          role="tab"
          aria-selected={effectiveMode === 'simple'}
          className={`bet-slip-tab${effectiveMode === 'simple' ? ' active' : ''}`}
          onClick={() => setMode('simple')}
        >
          Simple ({count})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={effectiveMode === 'combo'}
          className={`bet-slip-tab${effectiveMode === 'combo' ? ' active' : ''}`}
          onClick={() => setMode('combo')}
          disabled={count < 2}
          title={count < 2 ? 'Ajoutez au moins 2 sélections' : undefined}
        >
          Combiné
        </button>
        <button type="button" className="bet-slip-tab" disabled title="Bientôt disponible">
          Système
        </button>
      </div>

      <ul className="bet-slip-list">
        {selections.map((s) => (
          <li key={slipKey(s)} className="bet-slip-item">
            <div className="bet-slip-item-main">
              <span className="bet-slip-item-match">{s.matchLabel}</span>
              <span className="bet-slip-item-sel">{s.selectionLabel}</span>
            </div>
            <span className="bet-slip-item-odds">{formatOdds(s.odds)}</span>
            <button
              type="button"
              className="bet-slip-item-remove"
              onClick={() => remove(slipKey(s))}
              aria-label={`Retirer ${s.selectionLabel}`}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      <div className="bet-slip-stake">
        <label className="field">
          <span className="field-label">Mise {effectiveMode === 'simple' && count > 1 ? '(par pari)' : ''}</span>
          <div className="stake-input-wrap">
            <input
              type="number"
              min="1"
              step="1"
              value={stakeInput}
              onChange={(e) => setStakeInput(e.target.value)}
              aria-invalid={!stakeValid}
            />
            <span className="stake-unit">VC</span>
          </div>
        </label>
        <div className="quick-stakes">
          {QUICK_STAKES.map((amount) => (
            <button
              key={amount}
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setStakeInput(String(amount))}
            >
              {amount}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() =>
              setStakeInput(String(effectiveMode === 'combo' ? balance : Math.floor(balance / count)))
            }
          >
            ALL-IN
          </button>
        </div>
      </div>

      <dl className="bet-slip-summary">
        {effectiveMode === 'combo' && (
          <div>
            <dt>Cote totale</dt>
            <dd className="bet-slip-total-odds">{formatOdds(roundedComboOdds)}</dd>
          </div>
        )}
        <div>
          <dt>Mise totale</dt>
          <dd>{formatVC(totalStake)}</dd>
        </div>
        <div className="bet-slip-gain">
          <dt>Gains potentiels</dt>
          <dd>{formatVC(potentialWin)}</dd>
        </div>
      </dl>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        className="btn btn-primary btn-block bet-slip-place"
        onClick={handlePlace}
        disabled={submitting || !stakeValid || totalStake > balance}
        aria-busy={submitting}
      >
        {submitting
          ? 'Placement…'
          : effectiveMode === 'combo'
            ? 'Placer le combiné'
            : `Placer ${count > 1 ? count + ' paris' : 'le pari'}`}
      </button>
    </aside>
  );
}
