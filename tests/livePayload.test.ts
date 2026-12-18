import { it, expect } from "vitest";
import { safeSnapshot } from "../src/livePayload";
const seat = { seat: 1, name: "Dev-1", avatar_id: 3, online: true, mine: true };
const open = { version: 4, total: 10, round: "demo", players: [seat], answered: true };
it("accepts a participant snapshot and a settled result with answer zero", () => {
  expect(safeSnapshot(open)).toBe(true);
  expect(
    safeSnapshot({
      ...open,
      closed: "done",
      correct: 0,
      players: [{ ...seat, gain: 900 }],
    }),
  ).toBe(true);
});
it.each([
  "correct",
  "answer",
  "solution",
  "choice",
  "points",
  "gain",
  "outcome",
  "arrival",
])("rejects early %s at room and player level", (key) => {
  expect(safeSnapshot({ ...open, [key]: 0 })).toBe(false);
  expect(safeSnapshot({ ...open, players: [{ ...seat, [key]: 0 }] })).toBe(
    false,
  );
});
it("rejects malformed results", () => {
  for (const correct of [null, -1, 4, 1.1, "1"])
    expect(safeSnapshot({ ...open, closed: "done", correct })).toBe(false);
});
