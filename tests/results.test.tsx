// @vitest-environment jsdom
import { it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { Standings } from "../src/Standings";
afterEach(cleanup);
it.each([
  [[800], [1]],
  [
    [800, 200],
    [1, 2],
  ],
  [
    [900, 900, 600, 300],
    [1, 1, 3, 4],
  ],
  [
    [900, 800, 700, 700, 600, 500],
    [1, 2, 3, 3, 5, 6],
  ],
  [
    [0, 0, 0],
    [1, 1, 1],
  ],
])("competition places %j", (scores, places) => {
  const { container } = render(
    <Standings
      final
      lang="pt-BR"
      stage={5}
      title="Pódio"
      players={scores.map((points, id) => ({
        name: "Dev-" + id,
        points,
        id,
        mine: id === 0,
        gain: 0,
        outcome: "timeout",
      }))}
    />,
  );
  const rows = Array.from(container.querySelectorAll("li"));
  expect(rows.map((r) => Number(r.dataset.place))).toEqual(places);
  rows.forEach((r, i) => {
    expect(Boolean(r.querySelector("em b"))).toBe(places[i] <= 3);
    expect(r.textContent).toContain("Sem resposta");
    expect(r.querySelector(".delta b")?.textContent).toBe("+0 pts");
  });
});

it.each(["pt-BR", "en", "es", "fr"] as const)(
  "shows only earned bonuses in %s",
  (lang) => {
    const players = Array.from({ length: 6 }, (_, i) => ({
      id: i,
      name: "Dev-" + (i + 1),
      mine: !i,
      points: 1000 - i * 100,
      gain: 1000 - i * 100,
      arrival: i + 1,
      outcome: "hit" as const,
    }));
    const { container } = render(
      <Standings
        lang={lang}
        players={players}
        positionScoring
        stage={1}
        final={false}
        title="Ranking"
      />,
    );
    const rows = container.querySelectorAll(".delta");
    expect(rows[1].textContent).toMatch(/\+500 .+ \+400 \(2.+\) =\s*\+900 pts/);
    expect(rows[5].textContent).toMatch(/\+0 \(6.+\) =\s*\+500 pts/);
  },
);
