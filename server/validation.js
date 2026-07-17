/** Règles de validation partagées par les routes (mêmes règles que l'ancien mock). */

export const STARTING_BALANCE = 1000;
export const MIN_PASSWORD_LENGTH = 6;

/** Liste blanche d'avatars — doit rester alignée avec AVATAR_CHOICES du front. */
export const AVATAR_CHOICES = [
  '⚽', '🏆', '🎯', '🔥', '⭐', '🦁', '🦊', '🐺', '🦅', '🐉', '👑', '🚀',
];

const PSEUDO_RE = /^[\w.à-öø-ÿÀ-ÖØ-Þ-]+$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Lève une Error (message affiché à l'utilisateur) si le pseudo est invalide. */
export function validatePseudo(pseudo) {
  if (pseudo.length < 3 || pseudo.length > 20) {
    throw new Error('Le pseudo doit faire entre 3 et 20 caractères.');
  }
  if (!PSEUDO_RE.test(pseudo)) {
    throw new Error('Le pseudo ne peut contenir que lettres, chiffres, tirets et points.');
  }
}

export function validateEmail(email) {
  if (!EMAIL_RE.test(email)) {
    throw new Error('Adresse email invalide.');
  }
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);
  }
}

export function validateAvatar(avatar) {
  if (!AVATAR_CHOICES.includes(avatar)) {
    throw new Error('Avatar invalide.');
  }
}
