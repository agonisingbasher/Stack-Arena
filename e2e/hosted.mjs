// Opt-in: uses real Supabase anonymous sessions. Never log payloads, answers or tokens.
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
});
const settled = new Map();
const browsers = [],
  failures = new Set();
const button = (p, name) => p.getByRole("button", { name, exact: true });
const eventCount = async (p) =>
  Number(await p.locator("[data-events]").getAttribute("data-events"));
async function open(i) {
  const browser = await chromium.launch({
    executablePath: process.env.ARENA_CHROME || undefined,
    headless: !process.env.HEADED,
  });
  browsers.push(browser);
  const p = await browser.newPage({
    viewport: { width: i ? 375 : 1280, height: 850 },
  });
  p.setDefaultTimeout(35000);
  p.on("response", async (res) => {
    if (
      !["/rest/v1/rpc/arena_play", "/rest/v1/rpc/arena_identity"].some((path) =>
        new URL(res.url()).pathname.endsWith(path),
      ) ||
      res.request().method() !== "POST"
    )
      return;
    try {
      if (!res.ok()) {
        failures.add("RPC error " + res.status());
        return;
      }
      const v = await res.json();
      if (v.closed) {
        const closed = Date.parse(v.closed);
        if (v.next && Date.parse(v.next) - closed !== 4000)
          failures.add("reveal duration");
        if (closed < Date.parse(v.closeAt ?? v.deadline))
          failures.add("premature settlement");
        settled.set(v.code + v.stage, {
          early: Boolean(v.closeAt),
          saved: Date.parse(v.deadline) - closed,
        });
      }
      if (v.players && !v.positionScoring)
        failures.add("position migration missing");
      if (
        v.opens &&
        v.deadline &&
        Date.parse(v.deadline) - Date.parse(v.opens) !== v.seconds * 1000
      )
        failures.add("deadline");
      if (
        v.players &&
        !v.closed &&
        (v.correct !== undefined ||
          v.players.some((x) =>
            ["points", "arrival", "outcome", "gain"].some((key) => key in x),
          ))
      )
        failures.add("premature reveal");
      if (
        v.closed &&
        v.players?.some(
          (x) =>
            !Number.isInteger(x.gain) ||
            (x.outcome === "hit"
              ? x.gain !== 1100 - 100 * x.arrival
              : x.gain !== 0) ||
            !["hit", "miss", "timeout"].includes(x.outcome) ||
            (x.outcome === "hit") !==
              (x.gain >= 500 && Number.isInteger(x.arrival)),
        )
      )
        failures.add("invalid round result");
    } catch {
      if (!p.isClosed()) failures.add("unreadable RPC");
    }
  });
  return p;
}
async function connected(p) {
  await p.locator('[data-channel="SUBSCRIBED"]').waitFor();
}
async function customize(p, index) {
  await p.locator(".customize").click();
  await p.locator(".profile input").fill("Felipe");
  await p
    .locator(".icons button")
    .nth(index - 1)
    .click();
  await p.locator(".editor-actions button").first().click();
  await p.locator(".profile form").waitFor({ state: "hidden" });
}
async function match(a, b, leave, seconds, topic) {
  await a.goto("http://127.0.0.1:4173/Stack-Arena/?lang=pt-BR");
  await a.getByRole("button", { name: /Salas ao vivo/ }).click();
  await a.locator(".entry select[name=seconds]").selectOption(String(seconds));
  await a.locator("select[name=topic]").selectOption(topic);
  await customize(a, 4);
  await button(a, "Criar sala").click();
  const code = await a.locator("[data-code]").innerText();
  const link = await a.getByLabel("Convite").inputValue();
  assert.equal(new URL(link).searchParams.get("room"), code);
  await connected(a);
  await b.goto(link);
  assert.equal(await b.getByRole("textbox").inputValue(), code);
  await customize(b, 5);
  await button(b, "Entrar").click();
  await Promise.all([a, b].map((p) => p.locator("ol li").nth(1).waitFor()));
  await connected(b);
  await customize(b, 12);
  for (const p of [a, b]) {
    await p.locator('ol [data-avatar="12"]').waitFor();
    assert.match(await p.locator("ol").innerText(), /Felipe 2/);
    assert.equal(
      await p.locator("[data-seconds]").getAttribute("data-seconds"),
      String(seconds),
    );
    assert.equal(await p.locator("select").count(), 0);
    assert.equal(await p.locator(".rule").count(), 1);
    assert.equal(
      await p.locator("[data-topic]").getAttribute("data-topic"),
      topic,
    );
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      0,
    );
  }
  console.log("Lobby", topic, seconds, "s");
  assert((await eventCount(a)) > 0, "no Realtime join");
  const before = await eventCount(b);
  await button(a, "Iniciar").click();
  const questions = new Set();
  let scores = [0, 0],
    sharedHits = 0;
  for (let stage = 1; stage <= 5; stage++) {
    const pages = leave && stage > 1 ? [b] : [a, b];
    await Promise.all(
      pages.map((p) =>
        p.locator(".grid button").first().waitFor({ timeout: 13000 }),
      ),
    );
    const text = await b.locator("h2").innerText();
    assert(!questions.has(text), "repeated prompt");
    questions.add(text);
    if (stage === 1)
      assert((await eventCount(b)) > before, "no Realtime start");
    if (pages.length === 2)
      assert.equal((await a.locator("h2").innerText()) === text, true);
    if (leave === "silent" && stage === 1) await a.context().browser().close();
    const active = leave ? [b] : pages;
    await Promise.all(
      active.map((p) =>
        p
          .locator(".grid button")
          .nth(stage % 4)
          .click(),
      ),
    );
    if (leave === "explicit" && stage === 1) {
      await b.getByText("Resposta enviada", { exact: false }).waitFor();
      await button(a, "Sair").click();
    }
    const title = stage === 5 ? "Pódio" : "Classificação";
    await Promise.all(
      active.map((p) =>
        p
          .getByRole("heading", { name: title, exact: true })
          .waitFor({ timeout: seconds * 1000 + 6000 }),
      ),
    );
    const rankings = await Promise.all(
      active.map(async (p) => {
        assert.equal(
          await p.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          ),
          0,
        );
        return p
          .locator("ol li")
          .evaluateAll((rows) =>
            rows.map((row) => [
              Number(row.dataset.seat),
              parseInt(row.querySelector("strong").textContent, 10),
              parseInt(row.querySelector(".delta b").textContent, 10),
              row.querySelector(".delta").textContent,
            ]),
          );
      }),
    );
    assert.deepEqual(rankings[0], rankings.at(-1));
    const result = settled.get(code + stage);
    assert(result, "missing server close");
    assert.equal(result.early, leave !== "silent");
    if (leave !== "silent")
      assert(result.saved > 0, "did not close before deadline");
    console.log("Time saved in ms", result.saved);
    const board = rankings[0];
    assert.equal(board.length, 2);
    assert(board[0][1] >= board[1][1]);
    for (const [seat, total, gain] of board) {
      const delta = total - scores[seat - 1];
      assert.equal(delta, gain);
      assert(delta === 0 || (delta >= 500 && delta <= 1000));
      scores[seat - 1] = total;
    }
    if (!leave && board.every((x) => x[2] > 0)) sharedHits++;
    console.log("Stage", stage, "points by seat", scores);
  }
  if (!leave)
    console.log(
      "Rounds with two correct answers:",
      sharedHits,
      sharedHits ? "verified" : "inconclusive; run manual check",
    );
}
try {
  const [a, b] = await Promise.all([open(0), open(1)]);
  await match(a, b, false, 10, "db");
  await match(a, b, "explicit", 20, "arch");
  await match(a, b, "silent", 5, "syntax");
  assert.deepEqual([...failures], []);
  console.log("Three matches passed, including explicit exit and tab closure");
} finally {
  await Promise.all(browsers.map((b) => b.close()));
  await server.close();
}
