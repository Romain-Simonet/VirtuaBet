import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Navbar } from './Navbar';
import { PageLoader } from './Spinner';

/**
 * Enveloppe des pages réservées aux utilisateurs connectés :
 * vérifie la session, puis affiche la barre de navigation + la page.
 */
export function ProtectedLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="container page">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container">
          VirtuaBet — paris entre amis en monnaie 100&nbsp;% virtuelle (VC). Aucun argent réel
          n'est en jeu. 🎉
        </div>
      </footer>
    </div>
  );
}
