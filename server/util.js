/** Petits utilitaires HTTP partagés. */

/** Erreur porteuse d'un code HTTP (par défaut 400). */
export class HttpError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/** Enrobe un handler async pour router les rejets vers le middleware d'erreur. */
export function ah(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}
