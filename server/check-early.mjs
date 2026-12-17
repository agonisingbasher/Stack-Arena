import assert from "node:assert/strict";

export async function earlyTests({ owner, player, wait }) {
  async function room() {
    const [host, b, c] = await Promise.all([player(), player(), player()]);
    const { code } = await host.rpc("create_30");
    await b.rpc("join", code);
    await c.rpc("join", code);
    const r = await host.rpc("start", code);
    await wait(Date.parse(r.opens) + 40 - Date.now());
    return { host, b, c, code, id: r.round };
  }
  await Promise.all(
    ["answer", "leave", "timeout", "race"].map(async (scenario) => {
      const { host, b, c, code, id } = await room();
      const first = await b.rpc("answer", code, id, 2);
      assert(!first.closeAt && !first.closed);
      await c.rpc("answer", code, id, 1);
      if (scenario === "timeout") {
        // Tab disappears without explicit leave. Even stale presence counts.
        await owner.query(
          "update arena.players set seen='-infinity' where room=$1 and seat=1",
          [code],
        );
        const s = await b.rpc("close", code, id);
        assert(!s.closeAt && !s.closed);
        // Shorten the test clock after recording the two answers.
        await owner.query(
          "update arena.rounds set deadline=clock_timestamp()+interval '100 milliseconds' where id=$1",
          [id],
        );
        await wait(160);
        const end = await b.rpc("close", code, id);
        assert(end.closed);
        assert.equal(end.players.find((p) => p.seat === 1).outcome, "timeout");
        return;
      }
      if (scenario === "race") {
        await owner.query(
          "update arena.rounds set deadline=clock_timestamp()+interval '300 milliseconds' where id=$1",
          [id],
        );
        const last = await host.rpc("answer", code, id, 2);
        assert(!last.closed);
        await wait(350);
      } else {
        if (scenario === "leave") {
          await host.rpc("leave", code);
          await host.rpc("leave", code);
          await assert.rejects(host.rpc("answer", code, id, 2));
        } else {
          const last = await host.rpc("answer", code, id, 2);
          assert(last.closeAt, "missing early close after last answer");
          assert.equal(Date.parse(last.closeAt) - Date.parse(last.now), 700);
          assert(!last.closed && last.correct === undefined);
        }
        const early = await b.rpc("close", code, id);
        assert(early.closeAt && !early.closed && early.correct === undefined);
        assert(Date.parse(early.closeAt) < Date.parse(early.deadline));
        await wait(Date.parse(early.closeAt) + 45 - Date.now());
      }
      const [x, y] = await Promise.all([
        b.rpc("close", code, id),
        c.rpc("read", code),
      ]);
      assert(x.closed && x.closed === y.closed);
      assert.equal(Date.parse(x.next) - Date.parse(x.closed), 4000);
      assert.equal(x.players.find((p) => p.seat === 2).points, 1000);
      assert.equal(
        x.players.find((p) => p.seat === 1).points,
        scenario === "leave" ? 0 : 900,
      );
      assert.deepEqual(
        x.players.map((p) => p.points),
        y.players.map((p) => p.points),
      );
      assert.equal((await b.rpc("close", code, id)).stage, 1);
      if (scenario === "leave") {
        await wait(Date.parse(x.next) + 45 - Date.now());
        const next = await c.rpc("close", code, id);
        assert.equal(next.stage, 2);
        await wait(Date.parse(next.opens) + 40 - Date.now());
        await b.rpc("answer", code, next.round, 0);
        const last = await c.rpc("answer", code, next.round, 2);
        assert(last.closeAt && !last.closed);
      }
    }),
  );
  // Hold the round row across the cutoff. Neither a queued answer nor
  // simultaneous close requests may use a pre-lock timestamp.
  const { host, b, c, code, id } = await room();
  await b.rpc("answer", code, id, 2);
  await c.rpc("answer", code, id, 2);
  await owner.query("begin");
  await owner.query(
    "update arena.rounds set deadline=clock_timestamp()+interval '200 milliseconds' where id=$1",
    [id],
  );
  const late = assert.rejects(
    host.rpc("answer", code, id, 2),
    /answer unavailable/,
  );
  const closes = Promise.all([
    b.rpc("close", code, id),
    c.rpc("close", code, id),
  ]);
  await wait(300);
  await owner.query("commit");
  await late;
  const [one, two] = await closes;
  assert(one.closed && one.closed === two.closed);
  for (const r of [one, two])
    assert.deepEqual(
      r.players.map((p) => p.points),
      [1000, 900, 0],
    );
  console.log(
    "Final answer, explicit host leave, silent tab, deadline race and idempotence passed",
  );
}
