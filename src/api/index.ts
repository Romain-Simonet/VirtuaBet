import type { VirtuaBetApi } from './interface';
import { mockApi } from './mock';
import { createHttpApi } from './http';

const apiUrl = import.meta.env.VITE_API_URL?.trim();

/** `true` tant qu'aucun backend n'est configuré (voir `.env.example`). */
export const isMockMode = !apiUrl;

/**
 * Point d'entrée unique vers les données : toute l'interface passe par `api`.
 * Définissez `VITE_API_URL` dans `.env` pour basculer du mode démo vers
 * votre backend, sans toucher au reste du code.
 */
export const api: VirtuaBetApi = apiUrl ? createHttpApi(apiUrl) : mockApi;

export type { VirtuaBetApi } from './interface';
