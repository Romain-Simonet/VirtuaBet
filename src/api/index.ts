import type { VirtuaBetApi } from './interface';
import { createHttpApi } from './http';

/**
 * Point d'entrée unique vers les données : toute l'interface passe par `api`.
 *
 * Par défaut, l'API est servie sur la MÊME origine que le front (`/api`) : le
 * serveur local (`server/`) sert à la fois le front buildé et l'API. On peut
 * surcharger avec `VITE_API_URL` (ex. pour pointer un serveur distant sur le LAN).
 */
const apiUrl = import.meta.env.VITE_API_URL?.trim() || '/api';

export const api: VirtuaBetApi = createHttpApi(apiUrl);

export type { VirtuaBetApi } from './interface';
