// @vitest-environment jsdom
import {
  act,
  render,
  screen,
  fireEvent,
  cleanup,
} from "@testing-library/react";
import { it, expect, vi, afterEach } from "vitest";
const mock = vi.hoisted(() => ({
  rpc: vi.fn(),
  signInAnonymously: vi.fn(async () => ({ error: null })),
  removeChannel: vi.fn(),
  on: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: {
      getSession: async () => ({ data: { session: null } }),
      signInAnonymously: mock.signInAnonymously,
    },
    rpc: (...args: unknown[]) =>
      (args[1] as { action: string }).action === "leave"
        ? mock.rpc(...args)
        : { abortSignal: () => mock.rpc(...args) },
    channel: () => ({ on: mock.on.mockReturnValue({ subscribe: () => ({}) }) }),
    removeChannel: mock.removeChannel,
  }),
}));
afterEach(() => {
  cleanup();
  vi.resetModules();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.useRealTimers();
});
it("no key: no request and solo remains accessible", async () => {
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
  const { default: Live } = await import("../src/Live");
  const exit = vi.fn();
  render(<Live lang="en" exit={exit} />);
  expect(screen.getByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByText("Leave"));
  expect(exit).toHaveBeenCalled();
  expect(mock.rpc).not.toHaveBeenCalled();
});
it("guest: join, answer, close without host, remove subscription", async () => {
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_mock");
  const { default: Live } = await import("../src/Live");
  vi.useFakeTimers();
  const code = "ABCDE12345";
  const state = {
    version: 4,
    expires: new Date(Date.now() + 1800000).toISOString(),
    code,
    host: false,
    players: [
      { seat: 1, mine: false },
      { seat: 2, mine: true },
    ],
    now: new Date().toISOString(),
  };
  const round = {
    ...state,
    round: "r",
    stage: 5,
    opens: state.now,
    deadline: new Date(Date.now() + 5000).toISOString(),
    en: "Test",
    options: ["A", "B", "C", "D"],
  };
  mock.rpc.mockImplementation(async (_, body) => ({
    data:
      body.action === "join"
        ? state
        : body.action === "close"
          ? { ...round, correct: 1, closed: "done" }
          : {
              ...round,
              now: new Date().toISOString(),
              answered: body.action === "answer",
            },
  }));
  const ui = render(<Live lang="es" exit={() => {}} />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: code } });
  await act(async () => {
    fireEvent.click(screen.getByText("Entrar"));
  });
  expect(mock.signInAnonymously).toHaveBeenCalledOnce();
  expect(screen.queryByText("Iniciar")).toBeNull();
  await act(async () => {
    mock.on.mock.calls[0][2]();
  });
  expect(screen.getByText("Pregunta en inglés")).toBeTruthy();
  await act(async () => {
    fireEvent.click(screen.getByText("B"));
  });
  expect(mock.rpc).toHaveBeenCalledWith("arena_play", {
    action: "answer",
    pin: code,
    rid: "r",
    pick: 1,
  });
  expect(screen.queryByText(/✓/)).toBeNull();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5100);
  });
  expect(screen.queryByText(/✓ B/)).toBeNull();
  ui.unmount();
  expect(mock.removeChannel).toHaveBeenCalled();
});

it("handles a failed request and offers a direct solo action", async () => {
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_mock");
  mock.rpc.mockRejectedValueOnce(new Error("offline"));
  const { default: Live } = await import("../src/Live");
  const solo = vi.fn();
  render(<Live lang="pt-BR" exit={() => {}} solo={solo} />);
  fireEvent.click(screen.getByText("Criar sala"));
  await screen.findByRole("alert");
  fireEvent.click(screen.getByText("Jogar solo →"));
  expect(solo).toHaveBeenCalledOnce();
});
it("shows an expired invitation and permits exit", async () => {
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_mock");
  history.replaceState(null, "", "/Stack-Arena/?room=ABCDE12345&lang=fr");
  mock.rpc.mockResolvedValueOnce({ error: { message: "room expired" } });
  const { default: Live } = await import("../src/Live");
  render(<Live lang="fr" exit={() => {}} />);
  expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe(
    "ABCDE12345",
  );
  fireEvent.click(screen.getByText("Rejoindre"));
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Salle expirée",
  );
  history.replaceState(null, "", "/");
});
it("leaves a lobby cleanly even if the network disappears", async () => {
  const { default: Live } = await import("../src/Live");
  const code = "ABCDE12345";
  mock.rpc.mockResolvedValueOnce({
    data: {
      version: 4,
      code,
      host: true,
      players: [{ seat: 1, mine: true, online: true }],
      expires: new Date(Date.now() + 1800000).toISOString(),
      now: new Date().toISOString(),
    },
  });
  const view = render(<Live lang="en" exit={() => {}} />);
  fireEvent.click(screen.getByText("Create room"));
  await screen.findByText(code);
  mock.rpc.mockRejectedValueOnce(new Error("offline"));
  view.unmount();
  expect(mock.rpc).toHaveBeenLastCalledWith("arena_play", {
    action: "leave",
    pin: code,
  });
});

it("offers solo after four seconds while a slow room can still open", async () => {
  vi.useFakeTimers();
  const { default: Live } = await import("../src/Live");
  let finish!: (state: unknown) => void;
  mock.rpc.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const view = render(<Live lang="pt-BR" exit={() => {}} />);
  await act(async () => {
    fireEvent.click(screen.getByText("Criar sala"));
    await vi.advanceTimersByTimeAsync(4000);
  });
  expect(screen.getByRole("alert").textContent).toContain(
    "aguardar ou jogar solo",
  );
  await act(async () => {
    finish({
      data: {
        version: 4,
        code: "ABCDE12345",
        host: true,
        players: [{ seat: 1, mine: true, online: true }],
        expires: new Date(Date.now() + 1800000).toISOString(),
        now: new Date().toISOString(),
      },
    });
  });
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByText("ABCDE12345")).toBeTruthy();
  mock.rpc.mockResolvedValueOnce({ data: {} });
  view.unmount();
});

it.each([5, 10, 20, 30])(
  "locks the %i second room to the server choice",
  async (seconds) => {
    const { default: Live } = await import("../src/Live");
    const code = "ABCDE12345";
    mock.rpc.mockResolvedValueOnce({
      data: {
        version: 4,
        seconds,
        topic: "syntax",
        code,
        host: true,
        players: [{ seat: 1, mine: true, online: true }],
        expires: new Date(Date.now() + 1800000).toISOString(),
        now: new Date().toISOString(),
      },
    });
    const view = render(<Live lang="en" exit={() => {}} />);
    fireEvent.change(
      screen.getByRole("combobox", { name: /time per question/i }),
      {
        target: { value: String(seconds) },
      },
    );
    fireEvent.change(screen.getByRole("combobox", { name: /Topic/i }), {
      target: { value: "syntax" },
    });
    fireEvent.click(screen.getByText("Create room"));
    await screen.findByText(code);
    expect(mock.rpc).toHaveBeenCalledWith(
      "arena_play",
      expect.objectContaining({
        action: (seconds === 5 ? "create" : "create_" + seconds) + ":syntax",
      }),
    );
    expect(screen.getByText(seconds + " s")).toBeTruthy();
    expect(screen.getByText("Language syntax")).toBeTruthy();
    expect(screen.queryByRole("combobox")).toBeNull();
    mock.rpc.mockResolvedValueOnce({ data: {} });
    view.unmount();
  },
);

it.each(["pt-BR", "en", "es", "fr"] as const)(
  "rejects a duplicate session in %s",
  async (lang) => {
    const { default: Live } = await import("../src/Live");
    const { copy } = await import("../src/room");
    mock.rpc.mockResolvedValueOnce({
      error: { message: "session already joined" },
    });
    const view = render(<Live lang={lang} exit={() => {}} />);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "ABCDE12345" },
    });
    fireEvent.click(view.container.querySelector(".entry button")!);
    expect((await screen.findByRole("alert")).textContent).toContain(
      copy[lang][17],
    );
    expect(view.container.querySelector("[data-code]")).toBeNull();
    view.unmount();
    expect(mock.rpc).toHaveBeenCalledTimes(1);
  },
);

it.each([true, false])(
  "only an explicit exit sends leave in-game (%s)",
  async (explicit) => {
    const { default: Live } = await import("../src/Live");
    const code = "ABCDE12345";
    mock.rpc
      .mockResolvedValueOnce({
        data: {
          version: 4,
          code,
          players: [],
          round: "r",
          stage: 1,
          host: false,
          now: new Date().toISOString(),
        },
      })
      .mockResolvedValueOnce({ data: {} });
    const exit = vi.fn();
    const app = render(<Live lang="en" exit={exit} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: code } });
    await act(async () => {
      fireEvent.click(app.container.querySelector(".entry button")!);
    });
    if (explicit)
      await act(async () => {
        fireEvent.click(screen.getByText("Leave"));
      });
    app.unmount();
    expect(
      mock.rpc.mock.calls.filter((call) => call[1].action === "leave"),
    ).toHaveLength(explicit ? 1 : 0);
  },
);

it("uses the server closeAt, never the local headcount, and keeps the reveal for 4 seconds", async () => {
  const { default: Live } = await import("../src/Live");
  vi.useFakeTimers();
  const start = Date.now(),
    code = "ABCDE12345";
  mock.rpc.mockReset();
  vi.spyOn(performance, "now").mockImplementation(() => Date.now() - start);
  const iso = (offset: number) => new Date(start + offset).toISOString();
  const base = {
    version: 4,
    code,
    players: [],
    round: "r",
    host: false,
    stage: 1,
    opens: iso(0),
    deadline: iso(30000),
    pt: "Teste",
    options: ["A", "B", "C", "D"],
  };
  let settled = false;
  const closed = iso(730);
  mock.rpc.mockImplementation(async (_, body) => ({
    data:
      Date.now() >= start + 4730
        ? { ...base, stage: 2, round: "r2", now: iso(4750) }
        : {
            ...base,
            now: new Date().toISOString(),
            answered: true,
            closeAt: iso(700),
            ...((settled ||= body.action === "close")
              ? { closed, next: iso(4730), correct: 1 }
              : {}),
          },
  }));
  const app = render(<Live lang="pt-BR" exit={() => {}} />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: code } });
  await act(async () => {
    fireEvent.click(app.container.querySelector(".entry button")!);
  });
  const count = () =>
    mock.rpc.mock.calls.filter((c) => c[1].action === "close").length;
  await act(async () => {
    await vi.advanceTimersByTimeAsync(690);
  });
  expect(count()).toBe(0);
  expect(screen.queryByText(/✓ B/)).toBeNull();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(50);
  });
  expect(count()).toBe(1);
  expect(screen.getByText(/✓ B/)).toBeTruthy();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(3900);
  });
  expect(count()).toBe(1);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(130);
  });
  expect(count()).toBe(2);
});
