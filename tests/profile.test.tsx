// @vitest-environment jsdom
import { render, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import {
  ProfileEditor,
  empty,
  loadProfile,
  storageKey,
  storeProfile,
  cleanName,
} from "../src/Profile";
afterEach(() => {
  cleanup();
  localStorage.clear();
});
it.each(["pt-BR", "en", "es", "fr"] as const)("profile in %s", async (lang) => {
  const save = vi.fn(() => true);
  const v = render(<ProfileEditor profile={empty} lang={lang} save={save} />);
  fireEvent.click(v.getByRole("button"));
  const input = v.getByRole("textbox");
  fireEvent.change(input, { target: { value: "<svg>" } });
  expect(v.getByRole("alert").textContent).toBeTruthy();
  fireEvent.submit(input.closest("form")!);
  expect(save).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: "  João  " } });
  const icons = v.getByRole("group").querySelectorAll("button");
  expect(
    new Set(
      Array.from(icons, (b) => b.getAttribute("aria-label") || "").filter(
        Boolean,
      ),
    ).size,
  ).toBe(12);
  fireEvent.click(icons[11]);
  fireEvent.submit(input.closest("form")!);
  await v.findByRole("button", { expanded: false });
  expect(save).toHaveBeenCalledWith({ name: "João", avatar_id: 12 });
});
it("revalidates local data", () => {
  for (const x of [
    "{",
    "null",
    ...[
      { name: "X", avatar_id: 1 },
      { name: "Bob", avatar_id: 13 },
      { name: "Ana", avatar_id: 1.1 },
      { name: "<i>", avatar_id: 5 },
    ].map((x) => JSON.stringify(x)),
  ]) {
    localStorage.setItem(storageKey, x);
    expect(loadProfile()).toEqual(empty);
  }
  const good = { name: "Renée", avatar_id: 7 };
  storeProfile(good);
  expect(loadProfile()).toEqual(good);
  expect(cleanName("   ")).toBe("");
  expect(cleanName("12345678901234567")).toBeNull();
});
