/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * URL de base du backend (ex. http://localhost:3000/api).
   * Absente ou vide = mode démo : les données vivent dans le localStorage.
   */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
