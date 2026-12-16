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
} finally {
  await Promise.all(clients.map((c) => c.end()));
  await root.query("drop database if exists " + db);
  await root.end();
}
