import type { Seconds } from "../../shared/contracts";
export function score(
  correct: boolean | null,
  ms: number,
  answered = false,
  seconds: Seconds = 5,
) {
  const duration = seconds * 1000;
  if (answered) return null;
  if (!correct || !Number.isInteger(ms) || ms < 0 || ms >= duration) return 0;
  return 500 + Math.floor((500 * (duration - ms)) / duration);
}
