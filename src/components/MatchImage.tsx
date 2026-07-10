import { useState } from 'react';
import type { Match } from '../types';

/** Palette de dégradés de repli, choisie de façon stable par match. */
const FALLBACK_GRADIENTS = [
  'linear-gradient(135deg, #1d4ed8 0%, #0f2a6b 100%)',
  'linear-gradient(135deg, #0e9f4e 0%, #08512a 100%)',
  'linear-gradient(135deg, #7c3aed 0%, #3b1a75 100%)',
  'linear-gradient(135deg, #db2777 0%, #6b1238 100%)',
  'linear-gradient(135deg, #d97706 0%, #6b3a05 100%)',
  'linear-gradient(135deg, #0891b2 0%, #044452 100%)',
];

function gradientFor(matchId: string): string {
  let hash = 0;
  for (const char of matchId) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return FALLBACK_GRADIENTS[hash % FALLBACK_GRADIENTS.length];
}

/**
 * Affiche l'image du match (déposée dans `public/images/matches/`).
 * Si elle manque ou ne charge pas, un visuel de repli propre prend le relais.
 */
export function MatchImage({ match }: { match: Match }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className="match-image" style={{ background: gradientFor(match.id) }}>
      {!loaded && (
        <div className="match-image-fallback">
          <span className="match-image-team">{match.homeTeam}</span>
          <span className="match-image-vs">VS</span>
          <span className="match-image-team">{match.awayTeam}</span>
        </div>
      )}
      {!failed && (
        <img
          src={match.image}
          alt={`${match.homeTeam} contre ${match.awayTeam}`}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={{ opacity: loaded ? 1 : 0 }}
        />
      )}
    </div>
  );
}
