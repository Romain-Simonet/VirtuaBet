import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { MatchCard } from '../components/MatchCard';
import { BetSlip } from '../components/BetSlip';
import { DemoBanner } from '../components/DemoBanner';
import { PageLoader } from '../components/Spinner';
import type { Match } from '../types';

type Tab = 'upcoming' | 'finished';

const COMPETITION_ICONS: Record<string, string> = {
  FL1: '🇫🇷',
  WC: '🏆',
};

export function HomePage() {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<Tab>('upcoming');
  const [competition, setCompetition] = useState<string>('all');

  const load = useCallback(() => {
    let cancelled = false;
    setMatches(null);
    setError(false);
    api
      .getMatches()
      .then((loaded) => {
        if (!cancelled) setMatches(loaded);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(load, [load]);

  // Rechargement en place (sans écran de chargement) — après une simulation.
  const refetch = useCallback(() => {
    api.getMatches().then(setMatches).catch(() => {});
  }, []);

  const competitions = useMemo(() => {
    const map = new Map<string, { code: string; name: string; count: number }>();
    for (const m of matches ?? []) {
      if (m.status === 'finished') continue;
      const entry = map.get(m.competitionCode) ?? {
        code: m.competitionCode,
        name: m.competition,
        count: 0,
      };
      entry.count += 1;
      map.set(m.competitionCode, entry);
    }
    return [...map.values()];
  }, [matches]);

  if (error) {
    return (
      <div className="empty-state">
        <p>Impossible de charger les matchs.</p>
        <button type="button" className="btn btn-primary" onClick={load}>
          Réessayer
        </button>
      </div>
    );
  }

  if (!matches) return <PageLoader />;

  const byTab = matches.filter((m) =>
    tab === 'upcoming' ? m.status !== 'finished' : m.status === 'finished',
  );
  const visible =
    competition === 'all' ? byTab : byTab.filter((m) => m.competitionCode === competition);
  if (tab === 'finished') {
    visible.sort((a, b) => new Date(b.kickoff).getTime() - new Date(a.kickoff).getTime());
  }

  return (
    <div className="matches-layout">
      <div className="matches-main">
        <section className="hero">
          <h1>
            Pariez sur la <em>Ligue&nbsp;1</em>, défiez vos amis
          </h1>
          <p>Résultat, double chance, buteurs, combinés — 100 % virtuel, entre amis.</p>
        </section>

        <DemoBanner onChange={refetch} />

        <div className="tabs" role="tablist" aria-label="Filtrer les matchs">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'upcoming'}
            className={`tab${tab === 'upcoming' ? ' tab-active' : ''}`}
            onClick={() => setTab('upcoming')}
          >
            À venir
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'finished'}
            className={`tab${tab === 'finished' ? ' tab-active' : ''}`}
            onClick={() => setTab('finished')}
          >
            Terminés
          </button>
        </div>

        {tab === 'upcoming' && competitions.length > 0 && (
          <div className="category-bar" role="group" aria-label="Compétitions">
            <button
              type="button"
              className={`category-chip${competition === 'all' ? ' active' : ''}`}
              onClick={() => setCompetition('all')}
            >
              <span aria-hidden="true">🌍</span> Tous
            </button>
            {competitions.map((c) => (
              <button
                key={c.code}
                type="button"
                className={`category-chip${competition === c.code ? ' active' : ''}`}
                onClick={() => setCompetition(c.code)}
              >
                <span aria-hidden="true">{COMPETITION_ICONS[c.code] ?? '⚽'}</span> {c.name}
                <span className="category-count">{c.count}</span>
              </button>
            ))}
          </div>
        )}

        {visible.length === 0 ? (
          <p className="empty-state">
            {tab === 'upcoming'
              ? 'Aucun match à venir pour ce filtre. Revenez bientôt !'
              : 'Aucun match terminé pour le moment.'}
          </p>
        ) : (
          <div className="match-grid">
            {visible.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        )}
      </div>

      <div className="matches-side">
        <BetSlip />
      </div>
    </div>
  );
}
