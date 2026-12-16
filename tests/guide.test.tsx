// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import App from "../src/App";
import { labels } from "../src/i18n";
import { guide } from "../src/guide";
import { copy } from "../src/room";
import { ui } from "../src/ui";
import { score } from "../src/solo/score";
afterEach(cleanup);
for (const l of ["pt-BR", "en", "es", "fr"] as const) {
  it(
    "opens and closes the localized guide without starting a match: " + l,
    () => {
      history.replaceState(null, "", "/?lang=" + l);
      render(<App />);
      fireEvent.click(screen.getByText(labels[l][5]));
      const panel = screen.getByRole("region", { name: labels[l][5] });
      expect(document.activeElement).toBe(
        within(panel).getByRole("heading", { level: 1 }),
      );
      for (const token of [
        "GitHub Pages",
        "Supabase Realtime",
        "RLS",
        "BOT",
        copy[l][7],
      ])
        expect(panel.textContent).toContain(token);
      expect(within(panel).getAllByRole("heading", { level: 2 })).toHaveLength(
        3,
      );
      expect(screen.queryByRole("progressbar")).toBeNull();
      expect(copy[l]).toHaveLength(copy.en.length);
      expect(labels[l]).toHaveLength(labels.en.length);
      for (const value of [
        ...Object.values(guide[l]),
        ...Object.values(ui[l]),
        ...copy[l],
        ...labels[l].slice(0, 16),
      ])
        expect(value.trim()).toBeTruthy();
      if (l === "es" || l === "fr")
        expect(panel.textContent).toContain(labels[l][16]);
      fireEvent.click(screen.getByText("← " + labels[l][8]));
      expect(screen.getByText(labels[l][1])).toBeTruthy();
      expect(document.documentElement.lang).toBe(l);
    },
  );
}
it("never rewards a slower answer more and rejects invalid clock values", () => {
  let previous = 1000;
  for (let ms = 0; ms < 5000; ms++) {
    const n = score(true, ms)!;
    expect(n <= previous && n >= 500).toBe(true);
    previous = n;
  }
  for (const ms of [NaN, Infinity, 0.5, -1, 5000])
    expect(score(true, ms)).toBe(0);
});
