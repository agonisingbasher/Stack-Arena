import { it, expect } from "vitest";
import cases from "../shared/position-cases.json";
import { awardRound } from "../src/solo/score";
for (const [seconds, attempts, expected] of cases as [
  number,
  ([number, boolean] | null)[],
  number[],
][]) {
  it("arrival order " + seconds + "s " + expected.join(","), () => {
    const result = awardRound(
      attempts.map((a) => (a ? { ms: a[0], correct: a[1] } : null)),
      seconds * 1000,
    );
    expect(result.map((r) => r.gain)).toEqual(expected);
    expect(result.map((r) => r.arrival)).toEqual(
      expected.map((v) => (v ? (1100 - v) / 100 : undefined)),
    );
  });
}
