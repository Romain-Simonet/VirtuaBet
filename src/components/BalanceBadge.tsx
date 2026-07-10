import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatVC } from '../utils/format';

/**
 * Solde affiché en permanence dans la barre de navigation.
 * Il « pulse » à chaque variation pour rendre la mise à jour visible.
 */
export function BalanceBadge() {
  const { user } = useAuth();
  const [pulse, setPulse] = useState(false);
  const previousBalance = useRef<number | null>(null);

  const balance = user?.balance ?? 0;

  useEffect(() => {
    if (previousBalance.current !== null && previousBalance.current !== balance) {
      setPulse(true);
      const timeoutId = setTimeout(() => setPulse(false), 700);
      return () => clearTimeout(timeoutId);
    }
    previousBalance.current = balance;
  }, [balance]);

  useEffect(() => {
    previousBalance.current = balance;
  }, [balance]);

  if (!user) return null;

  return (
    <span className={`balance-badge${pulse ? ' balance-badge-pulse' : ''}`} title="Votre solde">
      <span aria-hidden="true">💰</span>
      {formatVC(balance)}
    </span>
  );
}
