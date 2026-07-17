/** Écusson d'équipe : URL d'image (football-data) OU emoji (seed), avec repli. */
export function Flag({ crest }: { crest?: string | null }) {
  if (crest && /^https?:\/\//.test(crest)) {
    return (
      <img
        className="flag flag-img"
        src={crest}
        alt=""
        aria-hidden="true"
        width={30}
        height={30}
        loading="lazy"
      />
    );
  }
  return (
    <span className="flag flag-emoji" aria-hidden="true">
      {crest || '⚽'}
    </span>
  );
}
