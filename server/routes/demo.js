import { Router } from 'express';
import { db } from '../db.js';
import { requireSession } from '../auth.js';
import { ah } from '../util.js';
import { settleFinishedMatches } from '../settle.js';

/**
 * Simulation de démonstration (soutenance) : révèle les vrais résultats des
 * matchs de démo (CDM 2026) et règle les paris. N'affecte QUE les matchs de
 * démo — jamais les vrais matchs de Ligue 1.
 */
export const demoRouter = Router();
demoRouter.use(requireSession);

demoRouter.get('/status', (_req, res) => {
  const total = db.prepare('SELECT COUNT(*) AS n FROM matches WHERE is_demo = 1').get().n;
  const pending = db
    .prepare("SELECT COUNT(*) AS n FROM matches WHERE is_demo = 1 AND status != 'finished'")
    .get().n;
  res.json({ total, pending });
});

/** Révèle les résultats pré-enregistrés des matchs de démo et règle les paris. */
demoRouter.post(
  '/simulate',
  ah((_req, res) => {
    const rows = db
      .prepare("SELECT * FROM matches WHERE is_demo = 1 AND status != 'finished'")
      .all();
    const now = new Date().toISOString();
    const upd = db.prepare(
      `UPDATE matches SET status = 'finished', score_home = ?, score_away = ?,
       scorers_json = ?, settled = 0, updated_at = ? WHERE id = ?`,
    );
    for (const row of rows) {
      const r = JSON.parse(row.demo_result_json || '{}');
      upd.run(r.home ?? 0, r.away ?? 0, JSON.stringify(r.scorers ?? []), now, row.id);
    }
    settleFinishedMatches();
    res.json({ simulated: rows.length });
  }),
);

/** Remet les matchs de démo « à venir » pour rejouer la démonstration. */
demoRouter.post(
  '/reset',
  ah((_req, res) => {
    const info = db
      .prepare(
        `UPDATE matches SET status = 'scheduled', score_home = NULL, score_away = NULL,
         scorers_json = NULL, settled = 0 WHERE is_demo = 1`,
      )
      .run();
    res.json({ reset: info.changes });
  }),
);
