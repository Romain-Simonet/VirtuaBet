import { NavLink, useNavigate } from 'react-router-dom';
import { isMockMode } from '../api';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './Avatar';
import { BalanceBadge } from './BalanceBadge';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner container">
        <NavLink to="/" className="brand">
          <img src="/logo.svg" alt="" width="34" height="34" />
          <span>
            Virtua<em>Bet</em>
          </span>
          {isMockMode && (
            <span className="demo-chip" title="Aucun backend configuré : les données sont stockées dans ce navigateur.">
              DÉMO
            </span>
          )}
        </NavLink>

        <nav className="nav-links" aria-label="Navigation principale">
          <NavLink to="/" end>
            Matchs
          </NavLink>
          <NavLink to="/bets">Mes paris</NavLink>
          <NavLink to="/friends">Amis</NavLink>
          <NavLink to="/profile">Profil</NavLink>
        </nav>

        <div className="navbar-right">
          <BalanceBadge />
          {user && (
            <NavLink to="/profile" className="navbar-user" title="Voir mon profil">
              <Avatar avatar={user.avatar} size="sm" />
              <span className="navbar-pseudo">{user.pseudo}</span>
            </NavLink>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
            Déconnexion
          </button>
        </div>
      </div>
    </header>
  );
}
