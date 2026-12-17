import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { questions } from "../src/solo/bank.ts";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4174, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.ARENA_CHROME || undefined,
});
async function run([width, height, lang]) {
  const mobile = width < 600;
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(11000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const shot = async (name) => {
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      0,
      lang + name,
    );
    assert.equal(
      await p
        .locator("button")
        .evaluateAll((bs) =>
          bs.some((b) => b.offsetHeight < 44 || b.offsetWidth < 44),
        ),
      false,
    );
    if (process.env.SHOTS)
      await p.screenshot({
        path: process.env.SHOTS + "/" + width + "-" + name + ".png",
        fullPage: true,
      });
  };
  await p.goto("http://127.0.0.1:4174/Stack-Arena/?lang=" + lang);
  await p.locator("h1").waitFor();
  await p.evaluate(() => document.fonts.ready);
  const seconds = { 375: 10, 320: 30, 390: 20 }[width] ?? 5;
  assert.equal(await p.locator("select[name=seconds]").inputValue(), "5");
  await p.locator("select[name=seconds]").selectOption(String(seconds));
  const topic =
    { 375: "syntax", 320: "front", 390: "arch", 1366: "back", 1280: "db" }[
      width
    ] ?? "mixed";
  await p.locator("select[name=topic]").selectOption(topic);
  await shot("home");
  await p.locator(".customize").click();
  await p.locator(".profile input").fill("Felipe0123456789");
  assert.equal(await p.locator(".icons button").count(), 12);
  await p.locator(".icons button").last().click();
  await shot("profile");
  await p.locator(".editor-actions button").first().click();
  await p.locator(".help").focus();
  await p.keyboard.press("Enter");
  await p.locator(".guide h1").waitFor();
  assert.equal(await p.locator(".guide h2").count(), 3);
  assert.match(await p.locator(".guide").innerText(), /Supabase Realtime/);
  assert.equal(await p.locator("html").getAttribute("lang"), lang);
  await shot("guide");
  await p.keyboard.press("Tab");
  assert.equal(await p.locator(".guide button:focus").count(), 1);
  await p.keyboard.press("Enter");
  await p.locator(".intro").waitFor();
  // Direct play must start even when the live module has never been downloaded.
  await p.context().setOffline(true);
  await p.locator(".actions button").first().click();
  await p.locator(".grid button").first().waitFor();
  await p.locator(".logo").click();
  await p.context().setOffline(false);
  await p.locator(".actions button").last().click();
  await p.locator(".entry").waitFor();
  assert.equal(
    await p.locator(".entry select[name=seconds]").inputValue(),
    "5",
  );
  await p.locator(".entry select[name=seconds]").selectOption(String(seconds));
  await p.locator("select[name=topic]").selectOption(topic);
  await shot("live");
  await p.context().setOffline(true);
  await p.locator(".entry button").last().click();
  await p.getByRole("alert").waitFor();
  await shot("offline");
  await p.locator("[role=alert] button").click();
  const seen = new Set();
  for (let i = 0; i < 5; i++) {
    const buttons = p.locator(".grid button");
    await buttons.first().waitFor();
    assert.equal(
      await p.locator("progress").getAttribute("max"),
      String(seconds * 1000),
    );
    const prompt = await p.locator("h2").innerText();
    seen.add(prompt);
    const q = questions(lang).find((item) => item.text === prompt);
    assert.ok(q);
    if (topic !== "mixed") assert.equal(q.topic, topic);
    await shot("question" + i);
    await buttons.nth((q.correct + (i === 2 ? 1 : 0)) % 4).click();
    await p.locator("ol").waitFor();
    assert.equal(await p.locator("li").filter({ hasText: "BOT" }).count(), 3);
    assert.equal(
      await p.locator("li.mine .tech-icon").getAttribute("data-avatar"),
      "12",
    );
    assert.match(await p.locator("li.mine").innerText(), /Felipe0123456789/);
    await shot("ranking" + i);
  }
  assert.equal(seen.size, 5);
  await p.locator(".podium").waitFor();
  await shot("podium");
  assert.match(await p.locator(".podium small").innerText(), /4\/5/);
  assert.deepEqual(errors, []);
  console.log(width, lang, seconds, await p.locator("li").allInnerTexts());
  await p.close();
}
try {
  await Promise.all(
    [
      [1366, 900, "pt-BR"],
      [360, 780, "en"],
      [375, 812, "pt-BR"],
      [320, 680, "fr"],
      [390, 844, "es"],
      [1280, 800, "en"],
    ].map(run),
  );
} finally {
  await browser.close();
  await server.close();
}
