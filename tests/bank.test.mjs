// @vitest-environment jsdom

import { it, expect, afterEach } from "vitest";
import { questions, draw, markSeen } from "../src/solo/bank";

const key = "stack-arena.solo.seen.v1";
afterEach(() => localStorage.clear());
for (const lang of ["pt-BR", "en"]) {
  it("bank lint " + lang, () => {
    const pool = questions(lang);
    const normalized = pool.map((q) =>
      q.text.toLowerCase().replace(/[^\p{L}\p{N}_]/gu, ""),
    );
    expect(pool.length).toBe(500);
    expect(new Set(normalized).size).toBe(500);
    let longest = 0,
      total = 0,
      chosen = 0;
    for (const q of pool) {
      expect(q.text.trim()).toBeTruthy();
      const opts = q.options.map((o) => o.trim());
      expect(opts.every(Boolean)).toBe(true);
      expect(new Set(opts).size).toBe(4);
      const len = opts[q.correct].length;
      if (opts.every((o, i) => i === q.correct || o.length < len)) longest++;
      chosen += len;
      total += opts.reduce((n, o) => n + o.length, 0);
    }
    expect(longest).toBeLessThanOrEqual(170);
    expect(chosen * 4).toBeLessThanOrEqual(total * 1.15);
    for (const t of ["db", "arch", "front", "back", "syntax"])
      for (let i = 0; i < 4; i++)
        expect(
          pool.filter((q) => q.topic === t && q.correct === i),
        ).toHaveLength(25);
  });
}
it.each(["mixed", "db", "arch", "front", "back", "syntax"])(
  "prioritizes unseen and rotates %s",
  (t) => {
    const size = t === "mixed" ? 500 : 100;
    const all = [];
    while (all.length < size + 5) {
      const hand = draw(t);
      expect(new Set(hand).size).toBe(5);
      hand.forEach(markSeen);
      all.push(...hand);
    }
    expect(new Set(all.slice(0, size)).size).toBe(size);
    expect(all.slice(size, size + 5)).toEqual(all.slice(0, 5));
  },
);
it("handles broken data and only records displayed cards", () => {
  localStorage.setItem(key, "not-json");
  const hand = draw("db");
  markSeen(hand[0]);
  markSeen(hand[0]);
  expect(JSON.parse(localStorage.getItem(key))).toEqual([hand[0]]);
  expect(draw("db")).not.toContain(hand[0]);
});
