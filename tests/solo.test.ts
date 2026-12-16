import { describe, it, expect } from "vitest";
import cases from "../shared/scoring.json";
import { score } from "../src/solo/score";
import { questions, draw } from "../src/solo/bank";
import { labels } from "../src/i18n";
describe("Q1", () => {
  for (const [i, row] of cases.entries())
    it("score " + i, () => {
      const [correct, time, answered, expected] = row as [
        boolean | null,
        number,
        boolean,
        number | null,
      ];
      expect(score(correct, time, answered)).toBe(expected);
    });
  it("draws five distinct rounds", () => expect(new Set(draw()).size).toBe(5));
  for (const l of ["es", "fr"] as const)
    it("English fallback " + l, () => {
      expect(questions(l)).toEqual(questions("en"));
      expect(labels[l][16]).toBeTruthy();
    });
  it("translated options preserve indices", () =>
    questions("en").forEach((q, i) => {
      expect(q.correct).toBe(questions("pt-BR")[i].correct);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options[q.correct]).toBeTruthy();
    }));
});

import timingCases from "../shared/timing.json";
import { modes } from "../shared/contracts";
for (const [seconds, ms, expected] of timingCases) {
  it("scores " + ms + " ms in " + seconds + " s", () => {
    const mode = modes.find((n) => n === seconds);
    expect(mode).toBeDefined();
    expect(score(true, ms, false, mode)).toBe(expected);
    expect(score(false, ms, false, mode)).toBe(0);
    expect(score(true, ms, true, mode)).toBeNull();
  });
}

it.each(["db", "arch", "front", "back", "syntax"] as const)(
  "six independent %s questions",
  (topic) => {
    const pool = questions("en");
    expect(pool.filter((q) => q.topic === topic)).toHaveLength(6);
    const picked = draw(topic);
    expect(new Set(picked).size).toBe(5);
    expect(picked.every((i) => pool[i].topic === topic)).toBe(true);
  },
);
