// Opt-in integration test. Creates two anonymous users and two short-lived rooms.
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
});
const browsers = [];
const streams = [[], []];
const failures = new Set();
const numbers = async (p) =>
  Number(await p.locator("[data-events]").getAttribute("data-events"));
const button = (p, name) => p.getByRole("button", { name, exact: true });
async function open(i) {
  const browser = await chromium.launch({
    executablePath: process.env.ARENA_CHROME || undefined,
    headless: !process.env.HEADED,
  });
  browsers.push(browser);
  const p = await browser.newPage();
  p.setDefaultTimeout(35000);
  p.on("response", async (res) => {
    if (
      !new URL(res.url()).pathname.endsWith("/rpc/arena_play") ||
      res.request().method() !== "POST"
    )
      return;
    try {
      const data = await res.json();
      if (!res.ok()) {
        if (data.message === "question missing") console.error("SEED REQUIRED");
        else console.error("RPC", res.status());
        return;
      }
      if (
        !data.closed &&
        (data.correct !== undefined ||
          data.players.some((x) => x.points !== undefined))
      )
        failures.add("premature reveal");
      streams[i].push(data);
    } catch {
      failures.add("unreadable RPC");
    }
  });
  await p.goto("http://127.0.0.1:4173/Stack-Arena/?lang=pt-BR");
  await p.getByRole("button", { name: /Salas ao vivo/ }).click();
  return p;
}
async function lobby(a, b) {
  await button(a, "Criar sala").click();
  const code = await a.locator("h2").innerText();
  assert.match(code, /^[0-9A-F]{10}$/);
  await a.locator('[data-channel="SUBSCRIBED"]').waitFor();
  await b.getByRole("textbox").fill(code);
  await button(b, "Entrar").click();
  await Promise.all([a, b].map((p) => p.locator("ol li").nth(1).waitFor()));
  await b.locator('[data-channel="SUBSCRIBED"]').waitFor();
  console.log("Two players connected. Host received UPDATE:", await numbers(a));
  if ((await numbers(a)) === 0) failures.add("no host Realtime UPDATE on join");
  const before = await numbers(b);
  const started = a.waitForResponse(
    (r) =>
      new URL(r.url()).pathname.endsWith("/rpc/arena_play") &&
      r.request().method() === "POST" &&
      r.request().postDataJSON().action === "start",
  );
  await button(a, "Iniciar").click();
  const response = await started;
  if (!response.ok())
    throw Error(
      (await response.json()).message === "question missing"
        ? "SEED REQUIRED"
        : "Start RPC failed",
    );

  await b.locator(".grid button").first().waitFor();
  if ((await numbers(b)) <= before)
    failures.add("no guest Realtime UPDATE on start");
}
try {
  const [a, b] = await Promise.all([open(0), open(1)]);
  await lobby(a, b);
  await Promise.all(
    [a, b].map((p, i) => p.locator(".grid button").nth(i).click()),
  );
  await Promise.all(
    [a, b].map((p) => p.getByText("Resultado", { exact: true }).waitFor()),
  );
  const [x, y] = streams.map((list) => list.at(-1));
  assert(
    x.closed &&
      x.closed === y.closed &&
      x.round === y.round &&
      x.deadline === y.deadline,
  );
  assert.deepEqual(x.options, y.options);
  assert.deepEqual(
    x.players.map((p) => p.points),
    y.players.map((p) => p.points),
  );
  for (const list of streams) assert(list.some((v) => v.answered && !v.closed));
  for (const p of x.players)
    assert(
      p.seat - 1 === x.correct
        ? p.points >= 500 && p.points <= 1000
        : p.points === 0,
    );
  console.log("Both answers, matching results and reveal confirmed");
  await delay(10500);
  for (const p of [a, b]) {
    await button(p, "Sair").click();
    await p.getByRole("button", { name: /Salas ao vivo/ }).click();
  }
  await lobby(a, b);
  await a.context().browser().close();
  // This test uses one private demo question. Only reuse its index after reveal.
  await b.locator(".grid button").nth(y.correct).click();
  await b.getByText("Resultado", { exact: true }).waitFor();
  const last = streams[1].at(-1);
  assert(
    last.closed &&
      last.round !== y.round &&
      last.players.find((p) => p.mine).points >= 500,
  );
  console.log("Guest closed and scored after host browser exited");
  assert.deepEqual([...failures], []);
  console.log("Realtime and hidden answers confirmed");
} catch (e) {
  console.error(
    "Hosted validation incomplete:",
    e.name,
    e.message.split("\n")[0].slice(0, 120),
    [...failures],
  );
  process.exitCode = 1;
} finally {
  await Promise.all(browsers.map((b) => b.close()));
  await server.close();
}
