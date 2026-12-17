type Attempt = { correct: boolean; ms: number } | null;

// Array order is seat order, also used by PostgreSQL for exact timestamp ties.
export function awardRound(attempts: Attempt[], duration: number) {
  const ordered = attempts
    .flatMap((a, seat) =>
      a?.correct && Number.isInteger(a.ms) && a.ms >= 0 && a.ms < duration
        ? [{ seat, ms: a.ms }]
        : [],
    )
    .sort((a, b) => a.ms - b.ms || a.seat - b.seat);
  return attempts.map((_, seat) => {
    const place = ordered.findIndex((a) => a.seat === seat) + 1;
    return {
      arrival: place || undefined,
      gain: place ? 500 + Math.max(0, 500 - 100 * (place - 1)) : 0,
    };
  });
}
