import { describe, it, expect } from "vitest";

import { awardRound } from "../src/solo/score";
import { questions, draw } from "../src/solo/bank";
import { labels } from "../src/i18n";
describe("Q1", () => {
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
    const [result] = awardRound([{ ms, correct: true }], seconds * 1000);
    expect(result.gain).toBe(expected > 0 ? 1000 : 0);
    expect(awardRound([{ ms, correct: false }], seconds * 1000)[0].gain).toBe(
      0,
    );
  });
}

it.each(["db", "arch", "front", "back", "syntax"] as const)(
  "twelve independent %s questions",
  (topic) => {
    const pool = questions("en");
    expect(pool.filter((q) => q.topic === topic)).toHaveLength(100);
    const picked = draw(topic);
    expect(new Set(picked).size).toBe(5);
    expect(picked.every((i) => pool[i].topic === topic)).toBe(true);
  },
);
