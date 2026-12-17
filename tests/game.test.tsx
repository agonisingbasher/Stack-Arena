// @vitest-environment jsdom
import {
  render,
  fireEvent,
  screen,
  act,
  cleanup,
} from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { ui } from "../src/ui";
import App from "../src/App";
import { labels } from "../src/i18n";
import { questions, language } from "../src/solo/bank";
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
for (const l of ["pt-BR", "en", "es", "fr"] as const)
  it("solo " + l, () => {
    vi.useFakeTimers();
    history.replaceState(null, "", "/Stack-Arena/?lang=" + l);
    const { container } = render(<App />);
    const t = labels[l];
    if (t[16]) expect(screen.getByText(t[16])).toBeTruthy();
    fireEvent.click(screen.getByText(t[5]));
    fireEvent.click(screen.getByText("← " + t[8]));
    fireEvent.click(screen.getByText(t[3] + " →"));
    for (let round = 0; round < 5; round++) {
      const h = screen.getByRole("heading");
      expect(h.parentElement?.lang).toBe(language(l));
      const q = questions(l).find((item) => item.text === h.textContent)!;
      if (round === 0) {
        act(() => vi.advanceTimersByTime(5000));
        expect(screen.getByRole("status").textContent).toContain(t[11]);
      } else {
        act(() => vi.advanceTimersByTime(1000));
        const buttons = container.querySelectorAll(".grid button");
        fireEvent.click(buttons[q.correct]);
        fireEvent.click(buttons[q.correct]);
        expect(screen.getByRole("status").textContent).toContain("+1000");
      }
      expect(container.querySelectorAll("ol li")).toHaveLength(4);
      expect(screen.getAllByText(/· BOT/)).toHaveLength(3);
      if (round === 0) {
        fireEvent.click(screen.getByText(ui[l].pause));
        act(() => vi.advanceTimersByTime(6000));
        expect(screen.getByRole("status").textContent).toContain(t[11]);
        fireEvent.click(screen.getByText(ui[l].resume));
      }
      act(() => vi.advanceTimersByTime(4000));
    }
    expect(container.querySelectorAll("li")).toHaveLength(4);
    expect(screen.getAllByText(/· BOT/)).toHaveLength(3);
    expect(container.querySelector("ol")?.textContent).toContain(
      t[10] + " 4000 pts",
    );
    fireEvent.click(screen.getByText(t[14] + " ↻"));
    expect(screen.getByText("0 pts")).toBeTruthy();
    fireEvent.click(screen.getByText(t[15]));
    expect(screen.getByText(t[1])).toBeTruthy();
  });

for (const seconds of [5, 10, 20, 30])
  it("solo deadline and half-time score " + seconds, () => {
    vi.useFakeTimers();
    history.replaceState(null, "", "/?lang=en");
    const { container } = render(<App />);
    const select = screen.getByRole("combobox", {
      name: /time per question/i,
    }) as HTMLSelectElement;
    expect(select.value).toBe("5");
    fireEvent.change(select, { target: { value: String(seconds) } });
    fireEvent.click(screen.getByText("Play now →"));
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("progressbar").getAttribute("max")).toBe(
      String(seconds * 1000),
    );
    act(() => vi.advanceTimersByTime(seconds * 500));
    vi.spyOn(Math, "random").mockReturnValue(0.1); // All three bots answer correctly at 28% of the deadline.
    const q = questions("en").find(
      (x) => x.text === screen.getByRole("heading").textContent,
    )!;
    fireEvent.click(container.querySelectorAll(".grid button")[q.correct]);
    expect(screen.getByRole("status").textContent).toContain("+700");
    act(() => vi.advanceTimersByTime(4000));
    act(() => vi.advanceTimersByTime(seconds * 1000 - 50));
    expect(screen.getByRole("progressbar")).toBeTruthy();
    act(() => vi.advanceTimersByTime(50));
    expect(screen.getByRole("status").textContent).toContain(labels.en[11]);
  });
