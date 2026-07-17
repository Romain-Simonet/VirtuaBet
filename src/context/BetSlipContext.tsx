import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { MarketKey } from '../types';
import { marketGroup } from '../utils/markets';

/** Une sélection posée dans le coupon (assez pour l'afficher et la parier). */
export interface SlipSelection {
  matchId: string;
  matchLabel: string;
  market: MarketKey;
  selection: string;
  selectionLabel: string;
  odds: number;
}

export function slipKey(s: Pick<SlipSelection, 'matchId' | 'market' | 'selection'>): string {
  return `${s.matchId}:${s.market}:${s.selection}`;
}

interface BetSlipValue {
  selections: SlipSelection[];
  count: number;
  isSelected(s: Pick<SlipSelection, 'matchId' | 'market' | 'selection'>): boolean;
  /** Ajoute la sélection, ou la retire si déjà présente (toggle). */
  toggle(s: SlipSelection): void;
  remove(key: string): void;
  clear(): void;
}

const BetSlipContext = createContext<BetSlipValue | null>(null);

export function BetSlipProvider({ children }: { children: ReactNode }) {
  const [selections, setSelections] = useState<SlipSelection[]>([]);

  const toggle = useCallback((sel: SlipSelection) => {
    setSelections((current) => {
      const key = slipKey(sel);
      // Déjà présente → on la retire (clic = bascule).
      if (current.some((s) => slipKey(s) === key)) {
        return current.filter((s) => slipKey(s) !== key);
      }
      // On peut cumuler plusieurs sélections d'un même match (résultat + over +
      // buteurs…), mais une SEULE par GROUPE corrélé (ex. résultat et double
      // chance portent sur le même événement → le dernier clic remplace l'autre).
      // Le marché buteur autorise plusieurs joueurs.
      if (sel.market === 'scorer') return [...current, sel];
      const group = marketGroup(sel.market);
      return [
        ...current.filter(
          (s) => !(s.matchId === sel.matchId && marketGroup(s.market) === group),
        ),
        sel,
      ];
    });
  }, []);

  const remove = useCallback((key: string) => {
    setSelections((current) => current.filter((s) => slipKey(s) !== key));
  }, []);

  const clear = useCallback(() => setSelections([]), []);

  const value = useMemo<BetSlipValue>(
    () => ({
      selections,
      count: selections.length,
      isSelected: (s) => selections.some((x) => slipKey(x) === slipKey(s)),
      toggle,
      remove,
      clear,
    }),
    [selections, toggle, remove, clear],
  );

  return <BetSlipContext.Provider value={value}>{children}</BetSlipContext.Provider>;
}

export function useBetSlip(): BetSlipValue {
  const ctx = useContext(BetSlipContext);
  if (!ctx) throw new Error('useBetSlip doit être utilisé dans <BetSlipProvider>.');
  return ctx;
}
