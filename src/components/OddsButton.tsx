import type { ReactNode } from 'react';
import { useBetSlip, type SlipSelection } from '../context/BetSlipContext';
import { formatOdds } from '../utils/format';

interface OddsButtonProps {
  selection: SlipSelection;
  label: ReactNode;
  /** 'box' = bouton carré (marchés) ; 'row' = ligne pleine largeur (buteurs). */
  variant?: 'box' | 'row';
}

/** Bouton de cote : (dé)sélectionne la sélection dans le coupon. */
export function OddsButton({ selection, label, variant = 'box' }: OddsButtonProps) {
  const { toggle, isSelected } = useBetSlip();
  const selected = isSelected(selection);
  const disabled = !Number.isFinite(selection.odds) || selection.odds <= 1;

  if (variant === 'row') {
    return (
      <button
        type="button"
        className={`scorer-btn${selected ? ' selected' : ''}`}
        onClick={() => toggle(selection)}
        disabled={disabled}
        aria-pressed={selected}
      >
        <span className="scorer-icon" aria-hidden="true">
          {selected ? '✓' : '⚽'}
        </span>
        <span className="scorer-name">{label}</span>
        <span className="scorer-odds-pill">{formatOdds(selection.odds)}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`odds-btn${selected ? ' selected' : ''}`}
      onClick={() => toggle(selection)}
      disabled={disabled}
      aria-pressed={selected}
    >
      <span className="odds-label">{label}</span>
      <span className="odds-value">{formatOdds(selection.odds)}</span>
    </button>
  );
}
