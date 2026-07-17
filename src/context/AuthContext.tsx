import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../api';
import type { RegisterInput, User } from '../types';

/** Fréquence de rafraîchissement du solde quand un backend est branché. */
const BALANCE_POLL_INTERVAL_MS = 15_000;

interface AuthContextValue {
  user: User | null;
  /** `true` tant que la session initiale n'a pas été vérifiée. */
  loading: boolean;
  login(identifier: string, password: string): Promise<void>;
  register(input: RegisterInput): Promise<void>;
  logout(): Promise<void>;
  /** Recharge l'utilisateur complet (profil, stats, solde). */
  refreshUser(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restauration de session au chargement.
  useEffect(() => {
    let cancelled = false;
    api
      .getCurrentUser()
      .then((currentUser) => {
        if (!cancelled) setUser(currentUser);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Solde « temps réel », voie 1 : événement local émis dès qu'une action
  // (pari placé, pari gagné…) modifie le solde.
  useEffect(() => {
    const onBalanceUpdate = (event: Event) => {
      const balance = (event as CustomEvent<number>).detail;
      setUser((current) => (current ? { ...current, balance } : current));
    };
    window.addEventListener('virtuabet:balance', onBalanceUpdate);
    return () => window.removeEventListener('virtuabet:balance', onBalanceUpdate);
  }, []);

  // Solde « temps réel », voie 2 : sondage régulier du serveur, pour capter
  // les changements décidés côté backend (règlement des paris après un match).
  useEffect(() => {
    if (!user) return;
    const intervalId = window.setInterval(async () => {
      try {
        const balance = await api.getBalance();
        setUser((current) =>
          current && current.balance !== balance ? { ...current, balance } : current,
        );
      } catch {
        // Session expirée ou serveur indisponible : on réessaiera au prochain tick.
      }
    }, BALANCE_POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(async (identifier: string, password: string) => {
    setUser(await api.login(identifier, password));
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    setUser(await api.register(input));
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    setUser(await api.getCurrentUser());
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser }),
    [user, loading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé dans <AuthProvider>.');
  }
  return context;
}
