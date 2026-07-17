import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // expose le dev server sur le réseau local (LAN)
    // En dev, le front (5173) proxifie les appels /api vers le serveur (3000).
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
