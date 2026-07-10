import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { Avatar } from '../components/Avatar';
import { PageLoader } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatVC } from '../utils/format';

const AVATAR_CHOICES = ['⚽', '🏆', '🎯', '🔥', '⭐', '🦁', '🦊', '🐺', '🦅', '🐉', '👑', '🚀'];

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [pseudo, setPseudo] = useState(user?.pseudo ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  if (!user) return <PageLoader />;

  const winRate =
    user.stats.betsWon + user.stats.betsLost > 0
      ? Math.round((user.stats.betsWon / (user.stats.betsWon + user.stats.betsLost)) * 100)
      : null;

  const handleAvatarChange = async (avatar: string) => {
    if (avatar === user.avatar) return;
    try {
      await api.updateProfile({ avatar });
      await refreshUser();
      showToast('Avatar mis à jour !', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Mise à jour impossible.', 'error');
    }
  };

  const handleProfileSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await api.updateProfile({ pseudo, email });
      await refreshUser();
      showToast('Profil mis à jour !', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Mise à jour impossible.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmNewPassword) {
      showToast('Les deux nouveaux mots de passe ne correspondent pas.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Mot de passe modifié.', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Modification impossible.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <>
      <h1 className="page-title">Mon profil</h1>

      <section className="card section profile-header">
        <Avatar avatar={user.avatar} size="lg" />
        <div>
          <h2 className="profile-pseudo">{user.pseudo}</h2>
          <p className="section-hint">Membre depuis le {formatDate(user.createdAt)}</p>
        </div>
        <div className="profile-balance">
          <span className="bet-card-figure-label">Solde actuel</span>
          <strong>{formatVC(user.balance)}</strong>
        </div>
      </section>

      <section className="card section">
        <h2>📊 Mes statistiques</h2>
        <div className="stats-grid">
          <div className="stat-tile">
            <span className="stat-value">{user.stats.betsPlaced}</span>
            <span className="stat-label">Paris placés</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value">{user.stats.betsWon}</span>
            <span className="stat-label">Paris gagnés</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value">{winRate !== null ? `${winRate} %` : '—'}</span>
            <span className="stat-label">Taux de réussite</span>
          </div>
          <div className="stat-tile">
            <span className="stat-value">{formatVC(user.stats.totalWinnings)}</span>
            <span className="stat-label">Gains nets</span>
          </div>
        </div>
      </section>

      <section className="card section">
        <h2>🎭 Mon avatar</h2>
        <div className="avatar-picker">
          {AVATAR_CHOICES.map((choice) => (
            <button
              key={choice}
              type="button"
              className={`avatar-choice${choice === user.avatar ? ' avatar-choice-active' : ''}`}
              onClick={() => handleAvatarChange(choice)}
              aria-label={`Choisir l'avatar ${choice}`}
              aria-pressed={choice === user.avatar}
            >
              {choice}
            </button>
          ))}
        </div>
      </section>

      <section className="card section">
        <h2>✏️ Mes informations</h2>
        <form onSubmit={handleProfileSubmit} className="form-narrow">
          <label className="field">
            <span className="field-label">Pseudo</span>
            <input
              type="text"
              value={pseudo}
              onChange={(event) => setPseudo(event.target.value)}
              minLength={3}
              maxLength={20}
              required
            />
          </label>
          <label className="field">
            <span className="field-label">Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={savingProfile}>
            {savingProfile ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </form>
      </section>

      <section className="card section">
        <h2>🔒 Mot de passe</h2>
        <form onSubmit={handlePasswordSubmit} className="form-narrow">
          <label className="field">
            <span className="field-label">Mot de passe actuel</span>
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          <label className="field">
            <span className="field-label">Nouveau mot de passe (6 caractères minimum)</span>
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              minLength={6}
              autoComplete="new-password"
              required
            />
          </label>
          <label className="field">
            <span className="field-label">Confirmer le nouveau mot de passe</span>
            <input
              type="password"
              value={confirmNewPassword}
              onChange={(event) => setConfirmNewPassword(event.target.value)}
              minLength={6}
              autoComplete="new-password"
              required
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={savingPassword}>
            {savingPassword ? 'Modification…' : 'Changer le mot de passe'}
          </button>
        </form>
      </section>
    </>
  );
}
