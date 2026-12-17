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
import { architecture } from "../src/Architecture";
import { labels } from "../src/i18n";
afterEach(cleanup);
for (const lang of ["pt-BR", "en", "es", "fr"] as const) {
  it("offers the architecture by both portfolio links in " + lang, () => {
    history.replaceState(null, "/", "/?lang=" + lang);
    render(<App />);
    const t = architecture[lang];
    for (const guide of [false, true]) {
      if (guide) fireEvent.click(screen.getByText(labels[lang][5]));
      const trigger = screen.getByRole("button", { name: t.title });
      expect(trigger.previousElementSibling?.getAttribute("href")).toContain(
        "personal-website/?lang=" + lang,
      );
      fireEvent.click(trigger);
      const region = screen.getByRole("region", { name: t.title });
      expect(trigger.getAttribute("aria-controls")).toBe(region.id);
      expect(document.activeElement).toBe(
        within(region).getByRole("heading", { name: t.title }),
      );
      const flow = within(region).getByRole("img");
      for (const token of [
        "React",
        "TypeScript",
        "Vite",
        "GitHub Pages",
        "Supabase",
        "PostgreSQL",
        "RPC",
        "RLS",
        "Realtime",
      ])
        expect(flow.getAttribute("aria-label")).toContain(token);
      for (const token of [
        t.login,
        t.score,
        t.roles,
        t.events,
        "GitHub Actions",
      ])
        expect(region.textContent).toContain(token);
      expect(region.textContent).not.toMatch(
        /https?:|sb_publishable|service_role|arena_/i,
      );
      if (guide)
        fireEvent.click(within(region).getByRole("button", { name: t.close }));
      else fireEvent.keyDown(document, { key: "Escape" });
      expect(document.activeElement).toBe(trigger);
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
    }
  });
}
it("follows language changes and dismisses outside", () => {
  history.replaceState(null, "", "/?lang=en");
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: architecture.en.title }));
  fireEvent.click(screen.getByRole("button", { name: /^fr$/i }));
  expect(
    screen.getByRole("region", { name: architecture.fr.title }),
  ).toBeTruthy();
  fireEvent.click(document.body);
  expect(
    screen.queryByRole("region", { name: architecture.fr.title }),
  ).toBeNull();
});
