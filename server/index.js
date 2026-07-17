import './env.js'; // charge server/.env — DOIT rester le premier import
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';

import './db.js';
import { startIngestion } from './ingest.js';
import { authRouter } from './routes/auth.js';
import { profileRouter } from './routes/profile.js';
import { friendsRouter, searchRouter } from './routes/friends.js';
import { matchesRouter } from './routes/matches.js';
import { betsRouter } from './routes/bets.js';
import { demoRouter } from './routes/demo.js';

const here = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);

const app = express();
app.use(express.json());
app.use(cookieParser());

// ── API ──────────────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/users', searchRouter); // GET /api/users/search
app.use('/api/users', profileRouter); // /api/users/me*
app.use('/api/friends', friendsRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/bets', betsRouter);
app.use('/api/demo', demoRouter);

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// ── Front buildé (même origine → aucun souci CORS/cookies) ───────────────────
const distDir = join(here, '..', 'dist');
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(join(distDir, 'index.html'));
  });
}

// ── Gestion d'erreur centralisée : Error → { message } + code HTTP ───────────
app.use((err, _req, res, _next) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: err.message || 'Erreur serveur.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`VirtuaBet server on http://0.0.0.0:${PORT}  (API: /api, front: dist/)`);
  startIngestion();
});
