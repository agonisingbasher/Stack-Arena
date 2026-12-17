// @vitest-environment jsdom
import { render, renderHook, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, expect, vi, it } from "vitest";
import { defaults, readSettings, soundKey, Synth } from "../src/audio";
import { Sound, useRoundSound } from "../src/Sound";
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it("defaults to effects only and rejects invalid storage", () => {
  for (const value of [
    "{",
    "null",
    '{"volume":101,"effects":true,"music":true}',
    '{"volume":5,"effects":0,"music":true}',
  ]) {
    localStorage.setItem(soundKey, value);
    expect(readSettings()).toEqual(defaults);
  }
});
it("persists independent preferences without requiring Web Audio", () => {
  const s = new Synth();
  const custom = { effects: false, music: true, volume: 0 };
  s.configure(custom);
  expect(new Synth().settings).toEqual(custom);
  vi.stubGlobal("AudioContext", undefined);
  expect(() => s.unlock()).not.toThrow();
  s.dispose();
});
it("continues if storage is blocked", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw Error();
  });
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw Error();
  });
  const s = new Synth();
  s.configure({ ...defaults, volume: 25 });
  expect(s.settings.volume).toBe(25);
});
it.each(["pt-BR", "en", "es", "fr"] as const)(
  "keyboard controls have names in %s",
  (lang) => {
    const ctx = vi.fn(function () {
      throw Error("disabled");
    });
    vi.stubGlobal("AudioContext", ctx);
    const v = render(<Sound lang={lang} />);
    expect(ctx).not.toHaveBeenCalled();
    const [fx, music] = v.getAllByRole("button");
    for (const el of [fx, music, v.getByRole("slider")])
      expect(el.getAttribute("aria-label")).toBeTruthy();
    fireEvent.click(fx);
    expect(readSettings().effects).toBe(false);
    expect(music.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(fx);
  },
);
it("ticks once per final second and emits only one result across server snapshots", () => {
  const spy = vi.spyOn(Synth.prototype, "play").mockImplementation(() => {});
  const { rerender } = renderHook(
    ({ r, t, o }: { r: string; t: number; o?: "hit" | "miss" | "timeout" }) =>
      useRoundSound(r, t, o),
    {
      initialProps: { r: "a", t: 30 } as {
        r: string;
        t: number;
        o?: "hit" | "miss" | "timeout";
      },
    },
  );
  for (const t of [5, 4, 3, 3, 2, 3, 2, 1, 0]) rerender({ r: "a", t });
  expect(spy.mock.calls.flat()).toEqual(["tick", "tick", "tick"]);
  rerender({ r: "a", t: 0, o: "hit" });
  rerender({ r: "a", t: 1 });
  rerender({ r: "a", t: 0, o: "hit" });
  rerender({ r: "b", t: 0 });
  expect(spy).toHaveBeenCalledTimes(4);
  rerender({ r: "b", t: 0, o: "miss" });
  rerender({ r: "c", t: 0, o: "timeout" });
  expect(spy.mock.calls.flat().slice(3)).toEqual(["hit", "miss", "miss"]);
});
