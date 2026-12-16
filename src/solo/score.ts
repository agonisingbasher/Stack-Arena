export const duration = 5000;
export function score(correct: boolean | null, ms: number, answered = false) {
  if (answered) return null;
  if (!correct || !Number.isInteger(ms) || ms < 0 || ms >= duration) return 0;
  return 500 + Math.floor((500 * (duration - ms)) / duration);
}
