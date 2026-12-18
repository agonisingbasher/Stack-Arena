import { accessTests } from "./check-access.mjs";
import { checkBank } from "./check-bank.mjs";
import { identityTests } from "./check-identity.mjs";
import { earlyTests } from "./check-early.mjs";
import pg from "pg";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const file = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const config = {
  host: "127.0.0.1",
  port: Number(process.env.TEST_PORT || 54542),
  user: "postgres",
  database: "postgres",
};
const root = new pg.Client(config);
await root.connect();
const db = "arena_test_" + randomUUID().replaceAll("-", "");
const clients = [];
async function connect() {
  const c = new pg.Client({ ...config, database: db });
  await c.connect();
  clients.push(c);
  return c;
}
async function player() {
  const c = await connect();
  await c.query("set role authenticated");
  await c.query("select set_config('test.uid',$1,false)", [randomUUID()]);
  return {
    c,
    async rpc(action, pin = "", rid = null, pick = null) {
      return (
        await c.query("select public.arena_play($1,$2,$3,$4) as s", [
          action,
          pin,
          rid,
          pick,
        ])
      ).rows[0].s;
    },
  };
}
const wait = (ms) => new Promise((done) => setTimeout(done, Math.max(0, ms)));
try {
  await root.query("create database " + db);
  const owner = await connect();
  for (const role of ["authenticated", "anon"]) {
    if (
      !(await owner.query("select 1 from pg_roles where rolname=$1", [role]))
        .rowCount
    )
      await owner.query("create role " + role);
  }
  await owner.query(
    `create schema auth;create function auth.uid() returns uuid language sql stable as $$ select current_setting('test.uid',true)::uuid $$;grant usage on schema auth to authenticated;`,
  );
  await owner.query("create publication supabase_realtime");
  await owner.query(file("./q3.sql"));
  const anon = await connect();
  await anon.query("set role anon");
  await assert.rejects(anon.query("select public.arena_play('create')"), {
    code: "42501",
  });
  for (const [ok, ms, dup, expected] of JSON.parse(
    file("../shared/scoring.json"),
  )) {
    assert.equal(
      (await owner.query("select arena.score($1,$2,$3) p", [ok, ms, dup]))
        .rows[0].p,
      expected,
    );
  }
  console.log("10 SQL scoring cases passed");
  await owner.query(
    "with q as (insert into arena.questions(pt,en,options) values ('Teste','Test',array['A','B','C','D']) returning id) insert into arena.answer_keys select id,2 from q",
  );
  const [a, b, other] = await Promise.all([player(), player(), player()]);
  const { code } = await a.rpc("create");
  assert.equal((await other.c.query("select * from public.rooms")).rowCount, 0);
  await assert.rejects(other.rpc("read", code), /unavailable/);
  await assert.rejects(a.rpc("create"), /try again later/);
  await assert.rejects(a.rpc("start", code), /cannot start/);
  const joined = await b.rpc("join", code);
  assert.equal(joined.players.length, 2);
  assert.equal((await b.c.query("select * from public.rooms")).rowCount, 1);
  for (const sql of [
    "select * from arena.answer_keys",
    "select * from arena.answers",
    "update arena.players set points=999",
    "delete from public.rooms",
  ]) {
    await assert.rejects(b.c.query(sql), { code: "42501" });
  }
  await assert.rejects(b.rpc("start", code), /cannot start/);
  await assert.rejects(other.rpc("close", code, randomUUID()), /unavailable/);
  const start = await a.rpc("start", code),
    id = start.round;
  assert(!start.options);
  assert.equal((await b.rpc("read", code)).deadline, start.deadline);
  await assert.rejects(b.rpc("answer", code, id, 2), /unavailable/);
  await assert.rejects(other.rpc("join", code), /unavailable/);
  await wait(Date.parse(start.opens) - Date.now() + 120);
  const s = await b.rpc("answer", code, id, 2);
  assert(s.answered && !("correct" in s) && !("points" in s.players[0]));
  assert.deepEqual(s.options, (await a.rpc("read", code)).options);
  await b.rpc("answer", code, id, 1);
  await a.rpc("answer", code, id, 1);
  assert(!(await b.rpc("close", code, id)).closed);
  await wait(Date.parse(start.deadline) - Date.now() + 60);
  await assert.rejects(b.rpc("answer", code, id, 1), /unavailable/);
  assert(!("correct" in (await a.rpc("read", code))));
  const both = await Promise.all([
    b.rpc("close", code, id),
    a.rpc("close", code, id),
  ]);
  const again = await b.rpc("close", code, id);
  for (const x of [...both, again]) {
    assert.equal(x.closed, again.closed);
    assert.equal(x.correct, 2);
    assert(x.players[0].points > 500 && x.players[0].points <= 1000);
    assert.equal(x.players[1].points, 0);
    assert.equal(x.players[0].points, again.players[0].points);
  }
  assert.equal(
    (await owner.query("select revision from public.rooms")).rows[0].revision,
    3,
  );
  console.log("RLS, timing, duplicate, secrecy and parallel close passed");
  const host = await player(),
    room = await host.rpc("create");
  await b.rpc("join", room.code);
  const second = await host.rpc("start", room.code);
  await host.c.end();
  clients.splice(clients.indexOf(host.c), 1);
  await wait(Date.parse(second.deadline) - Date.now() + 60);
  const done = await b.rpc("close", room.code, second.round);
  assert(done.closed && done.players.every((p) => p.points === 0));
  console.log("Guest closed after host disconnected");
  await owner.query(file("./q4.sql"));
  await owner.query(file("./timing.sql"));
  await owner.query(file("./topics.sql"));
  await owner.query(file("./results.sql"));
  const oldHost = await player();
  const oldRoom = await oldHost.rpc("create");
  await owner.query(file("./position.sql"));
  await owner.query(file("./early.sql"));
  await owner.query(file("./identity.sql"));
  await owner.query(file("./hardening.sql"));
  await owner.query(file("./hardening.sql")); // idempotence in the disposable DB
await owner.query(file("./question-count.sql"));
await owner.query(file("./question-count.sql")); // idempotence
const countHost = await player();
const countRoom = await countHost.rpc("create_10x10:db");
assert.equal(countRoom.total, 10);
await assert.rejects(countHost.rpc("createx7"));
  await checkBank(owner, file("./bank-lint.sql"));
  assert.equal(
    (await oldHost.rpc("read", oldRoom.code)).positionScoring,
    false,
  );
  await assert.rejects(
    oldHost.c.query("select * from arena.round_awards(null)"),
    { code: "42501" },
  );
  assert.equal((await b.rpc("read", room.code)).seconds, 5);
  for (const [seconds, ms, points] of JSON.parse(
    file("../shared/timing.json"),
  )) {
    const { rows } = await owner.query(
      "select arena.score(true,$1,false,$2) as points",
      [ms, seconds],
    );
    assert.equal(rows[0].points, points);
  }
  await assert.rejects(a.rpc("create_20:unknown"), /invalid action/);
  console.log("20 proportional scoring cases passed");
  assert.equal((await b.rpc("read", room.code)).stage, 5);
  const [lead, ...people] = await Promise.all(
    Array.from({ length: 7 }, player),
  );
  const k = (await lead.rpc("create")).code;
  const joins = await Promise.allSettled(people.map((p) => p.rpc("join", k)));
  assert.equal(joins.filter((j) => j.status === "fulfilled").length, 5);
  assert.match(
    joins.find((j) => j.status === "rejected").reason.message,
    /room full/,
  );
  const [guest, peer, ...rest] = people.filter(
    (_, i) => joins[i].status === "fulfilled",
  );
  await assert.rejects(lead.rpc("start", k), /question missing/);
  await rest[0].rpc("leave", k);
  assert.equal((await lead.rpc("read", k)).players.length, 5);
  await owner.query(
    "update arena.players set seen=now()-interval '40 seconds' where room=$1 and uid=$2",
    [k, (await rest[1].c.query("select auth.uid() as uid")).rows[0].uid],
  );
  assert.equal((await lead.rpc("read", k)).players.length, 4);
  await owner.query(
    "with q as (insert into arena.questions(pt,en,options) select 'PT'||i,'EN'||i,array['A','B','C','D'] from generate_series(1,4) i returning id) insert into arena.answer_keys select id,2 from q",
  );
  for (const [seconds, attempts, expected] of JSON.parse(
    file("../shared/position-cases.json"),
  )) {
    const users = await Promise.all(attempts.map(() => player()));
    const host = users[0];
    const { code } = await host.rpc(
      seconds === 5 ? "create" : "create_" + seconds,
    );
    for (const member of users.slice(1)) await member.rpc("join", code);
    const start = await host.rpc("start", code);
    assert.equal(start.positionScoring, true);
    // Synthetic arrivals use the real close path in this disposable test database only.
    await owner.query(
      "update arena.rounds set opens=now()-make_interval(secs=>$2+1),deadline=now()-interval '1 second' where id=$1",
      [start.round, seconds],
    );
    for (const [index, a] of attempts.entries()) {
      if (!a) continue;
      await owner.query(
        `insert into arena.answers(room,stage,uid,choice,received)
 select r.room,r.stage,p.uid,$1,r.opens + $2 * interval '1 millisecond' from arena.rounds r join arena.players p on r.room=p.room where r.id=$3 and p.seat=$4`,
        [a[1] ? 2 : 1, a[0], start.round, index + 1],
      );
    }
    const result = await users.at(-1).rpc("close", code, start.round);
    const seats = result.players.sort((a, b) => a.seat - b.seat);
    assert.deepEqual(
      seats.map((p) => p.points),
      expected,
    );
    assert.deepEqual(
      seats.map((p) => p.gain),
      expected,
    );
    assert.deepEqual(
      seats.map((p) => p.arrival),
      expected.map((v) => (v ? (1100 - v) / 100 : undefined)),
    );
    for (const user of users) {
      await user.c.end();
      clients.splice(clients.indexOf(user.c), 1);
    }
  }
  console.log("Shared position cases passed");
  await accessTests({ owner, player, anon });
  await identityTests({ player, anon });
  await earlyTests({ owner, player, wait });
  await assert.rejects(lead.rpc("create_60"), /invalid action/);
  for (const seconds of [10, 20, 30]) {
    const creator = await player(),
      visitor = await player();
    const created = await creator.rpc("create_" + seconds);
    assert.equal(created.seconds, seconds);
    const pin = created.code;
    assert.equal((await visitor.rpc("join", pin, null, 5)).seconds, seconds);
    await assert.rejects(
      creator.c.query("update public.rooms set round_seconds=5 where code=$1", [
        pin,
      ]),
      { code: "42501" },
    );
    await assert.rejects(visitor.rpc("start", pin), /cannot start/);
    const first = await creator.rpc("start", pin, null, 5);
    assert.equal(
      Date.parse(first.deadline) - Date.parse(first.opens),
      seconds * 1000,
    );
    const view = await visitor.rpc("close", pin, first.round, 5);
    assert.equal(view.deadline, first.deadline);
    assert(!view.closed);
  }
  console.log(
    "Local RPC contract: fixed lobby time, no client override, 10/20/30s passed",
  );
  let state = await lead.rpc("start", k);
  await lead.c.end();
  clients.splice(clients.indexOf(lead.c), 1);
  await assert.rejects(other.rpc("join", k), /already started/);
  let total = 0;
  const seen = new Set();
  for (let i = 1; i <= 5; i++) {
    assert.equal(state.stage, i);
    assert.equal(Date.parse(state.deadline) - Date.parse(state.opens), 5000);
    assert(!state.correct && !state.closed);
    const id = state.round;
    await wait(Date.parse(state.opens) - Date.now() + 100);
    const response = await guest.rpc("answer", k, id, 2);
    assert(
      !("correct" in response) &&
        response.players.every((p) => p.points === undefined),
    );
    assert(response.answered);
    seen.add(response.en);
    await assert.rejects(guest.rpc("answer", k, id, 0), /answer unavailable/);
    await peer.rpc("answer", k, id, 1);
    await wait(Date.parse(state.deadline) - Date.now() + 60);
    const [x, y] = await Promise.all([
      guest.rpc("close", k, id),
      peer.rpc("close", k, id),
    ]);
    assert.equal(x.closed, y.closed);
    assert.equal(x.correct, 2);
    assert.equal(x.players[0].gain, x.players[0].points - total);
    assert.equal(x.players.filter((p) => p.outcome === "timeout").length, 2);
    assert(
      x.players[0].mine &&
        x.players[0].points > total + 500 &&
        x.players[0].points <= total + 1000,
    );
    total = x.players[0].points;
    assert.equal(total, y.players[0].points);
    assert(x.players.slice(1).every((p) => p.points === 0));
    console.log("Q4 stage", i, "total", total);
    if (i === 5) {
      assert(!x.next);
      assert.equal((await guest.rpc("close", k, id)).players[0].points, total);
      break;
    }
    await wait(Date.parse(x.next) - Date.now() + 50);
    const next = await Promise.all([
      peer.rpc("close", k, id),
      guest.rpc("close", k, id),
    ]);
    assert.equal(next[0].round, next[1].round);
    state = next[0];
    await assert.rejects(guest.rpc("answer", k, id, 0), /unavailable/);
  }
  assert.equal(seen.size, 5);
  await owner.query("update public.rooms set expires_at=now() where code=$1", [
    k,
  ]);
  await assert.rejects(guest.rpc("read", k), /expired/);
  assert.equal(
    (await guest.c.query("select * from public.rooms where code=$1", [k]))
      .rowCount,
    0,
  );
  console.log(
    "Q4 six seats, presence, host exit, five unique rounds, concurrency and expiry passed",
  );
  await owner.query("update arena.questions set topic='arch'");
  for (const topic of ["db", "front", "back", "syntax", "arch"]) {
    await owner.query(
      "with q as (insert into arena.questions(topic,pt,en,options) select $1,'PT'||i,'EN'||i,array['A','B','C','D'] from generate_series(1,6) i returning id) insert into arena.answer_keys select id,2 from q",
      [topic],
    );
    const host = await player(),
      client = await player();
    const lobby = await host.rpc("create_20:" + topic);
    assert.equal(lobby.topic, topic);
    assert.equal((await client.rpc("join", lobby.code)).topic, topic);
    await assert.rejects(
      host.c.query("update public.rooms set topic='mixed' where code=$1", [
        lobby.code,
      ]),
      { code: "42501" },
    );
    let cur = await host.rpc("start", lobby.code);
    const ids = new Set();
    for (let i = 1; i <= 5; i++) {
      const item = (
        await owner.query(
          "select q.topic,q.id from arena.rounds r join arena.questions q on r.question=q.id where r.id=$1",
          [cur.round],
        )
      ).rows[0];
      assert.equal(item.topic, topic);
      ids.add(item.id);
      assert.equal(cur.stage, i);
      assert.equal(cur.seconds, 20);
      await owner.query(
        "update arena.rounds set opens=now()-interval '21 seconds', deadline=now()-interval '1 second' where id=$1",
        [cur.round],
      );
      await client.rpc("close", lobby.code, cur.round);
      await owner.query(
        "update arena.rounds set closed=now()-interval '4 seconds' where id=$1",
        [cur.round],
      );
      cur = await client.rpc("close", lobby.code, cur.round);
    }
    assert.equal(ids.size, 5);
  }
  console.log("Five locked topics, five distinct rounds per topic passed");
  await Promise.all(
    Array.from({ length: 9 }, async (_, index) => {
      const hits = 1 + Math.floor(index / 3),
        closer = index % 3;
      const group = await Promise.all([player(), player(), player()]);
      const { code } = await group[0].rpc("create");
      for (const u of group.slice(1)) await u.rpc("join", code);
      await assert.rejects(
        group[1].rpc("join", code),
        /session already joined/,
      );
      const start = await group[0].rpc("start", code);
      for (let i = 0; i < 3; i++) {
        await wait(Date.parse(start.opens) + 400 + i * 800 - Date.now());
        const x = await group[i].rpc(
          "answer",
          code,
          start.round,
          i < hits ? 2 : 0,
        );
        assert(
          x.answered &&
            x.correct === undefined &&
            x.players.every(
              (p) =>
                p.points === undefined &&
                p.gain === undefined &&
                p.outcome === undefined &&
                p.arrival === undefined,
            ),
        );
        if (i === 1)
          await assert.rejects(
            group[i].rpc("answer", code, start.round, i < hits ? 0 : 2),
            /answer unavailable/,
          );
      }
      assert(!(await group[closer].rpc("close", code, start.round)).closed);
      await wait(Date.parse(start.deadline) + 90 - Date.now());
      const res = await group[closer].rpc("close", code, start.round);
      const seats = [...res.players].sort((a, b) => a.seat - b.seat);
      seats.forEach((p, i) => {
        assert.equal(p.gain, p.points);
        assert.equal(p.gain, i < hits ? 1000 - i * 100 : 0);
        assert.equal(p.outcome, i < hits ? "hit" : "miss");
        assert.equal(p.arrival, i < hits ? i + 1 : undefined);
        if (i && i < hits) assert(p.points < seats[i - 1].points);
      });
      console.log(
        "hits, closer, totals",
        hits,
        closer + 1,
        seats.map((x) => x.points),
      );
      seats.forEach((p, i) =>
        assert(i < hits ? p.points >= 500 : p.points === 0),
      );
      for (const u of group)
        assert.deepEqual(
          (await u.rpc("close", code, start.round)).players.map(
            (x) => x.points,
          ),
          res.players.map((x) => x.points),
        );
    }),
  );
} finally {
  await Promise.all(clients.map((c) => c.end()));
  await root.query("drop database if exists " + db);
  await root.end();
}
