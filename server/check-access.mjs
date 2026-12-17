import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
// Only the disposable DB constructed by check.mjs. No HTTP or production credentials.
export async function accessTests({ owner, player, anon }) {
  const [host, guest, stranger] = await Promise.all([
    player(),
    player(),
    player(),
  ]);
  const scalar = async (sql, args = []) =>
    (await owner.query(sql, args)).rows[0].v;
  assert.equal(
    await scalar(
      "select count(*)::int v from pg_class where relnamespace in ('public'::regnamespace,'arena'::regnamespace) and (relkind in ('v','m') or (relkind='r' and not relrowsecurity))",
    ),
    0,
  );
  assert.deepEqual(
    (
      await owner.query(
        "select schemaname,tablename from pg_publication_tables where pubname='supabase_realtime'",
      )
    ).rows,
    [{ schemaname: "public", tablename: "rooms" }],
  );
  const routines = (
    await owner.query(
      `select proname,prosecdef,proconfig,has_function_privilege('anon',oid,'execute') as guest,has_function_privilege('authenticated',oid,'execute') as signed from pg_proc where pronamespace in ('public'::regnamespace,'arena'::regnamespace)`,
    )
  ).rows;
  for (const fn of routines) {
    if (fn.prosecdef) assert(fn.proconfig?.includes('search_path=""'));
    assert(!fn.guest, fn.proname);
    if (fn.signed)
      assert(
        ["arena_play", "arena_identity", "active_member"].includes(fn.proname),
      );
  }
  for (const c of [guest.c, anon]) {
    for (const table of [
      "questions",
      "answer_keys",
      "answers",
      "rounds",
      "players",
      "request_budget",
    ])
      await assert.rejects(c.query("select * from arena." + table), {
        code: "42501",
      });
    for (const sql of [
      "update arena.players set points=1",
      "update arena.answers set received=now()",
      "update public.rooms set host=gen_random_uuid()",
      "delete from public.rooms",
    ])
      await assert.rejects(c.query(sql), { code: "42501" });
  }
  await assert.rejects(anon.query("select public.arena_play('create')"), {
    code: "42501",
  });
  const { code } = await host.rpc("create");
  const other = await stranger.rpc("create");
  await guest.rpc("join", code);
  await guest.rpc("join", other.code);
  const otherRound = await stranger.rpc("start", other.code);
  const r = await host.rpc("start", code);
  const visible = async (c) =>
    (await c.query("select code from public.rooms where code=$1", [code]))
      .rowCount;
  assert.equal(await visible(stranger.c), 0);
  assert.equal(await visible(guest.c), 1);
  for (const action of ["read", "answer", "close", "leave"])
    await assert.rejects(stranger.rpc(action, code, r.round, 2), /unavailable/);
  await assert.rejects(
    guest.c.query(
      "select public.arena_play(action=>'answer',points=>1,seat=>1)",
    ),
    { code: "42883" },
  );
  await owner.query(
    "update arena.rounds set opens=clock_timestamp()-interval '1 second', deadline=clock_timestamp()+interval '10 seconds' where id=$1",
    [r.round],
  );
  for (const rid of [randomUUID(), otherRound.round, null])
    await assert.rejects(guest.rpc("answer", code, rid, 2), /unavailable/);
  for (const pick of [-1, 4, null])
    await assert.rejects(
      guest.rpc("answer", code, r.round, pick),
      /unavailable/,
    );
  const first = await guest.rpc("answer", code, r.round, 2);
  assert(first.answered && !first.closed && !("correct" in first));
  assert(
    first.players.every(
      (p) => !["points", "gain", "outcome", "arrival"].some((k) => k in p),
    ),
  );
  const snapshot = async () =>
    (
      await owner.query(
        "select uid,choice,received from arena.answers where room=$1",
        [code],
      )
    ).rows;
  const saved = await snapshot();
  assert.equal(saved.length, 1);
  assert.equal(
    saved[0].uid,
    (await guest.c.query("select auth.uid() as id")).rows[0].id,
  );
  await assert.rejects(guest.rpc("answer", code, r.round, 0), /unavailable/);
  assert.deepEqual(await snapshot(), saved);
  await owner.query(
    "update arena.rounds set deadline=clock_timestamp()-interval '1 millisecond' where id=$1",
    [r.round],
  );
  await assert.rejects(host.rpc("answer", code, r.round, 2), /unavailable/);
  assert.deepEqual(await snapshot(), saved);
  await guest.rpc("leave", code);
  assert.equal(await visible(guest.c), 0);
  await assert.rejects(guest.rpc("read", code), /unavailable/);
  assert.equal(
    (await host.rpc("read", code)).players.find((p) => p.mine).points,
    0,
  );
  const limited = await player();
  const uid = (await limited.c.query("select auth.uid() as id")).rows[0].id;
  const lobby = await limited.rpc("create");
  for (const [bucket, limit, op] of [
    [
      "profile",
      12,
      () =>
        limited.c.query("select public.arena_identity('profile',$1,'Lee',2)", [
          lobby.code,
        ]),
    ],
    ["join", 12, () => limited.rpc("join", lobby.code)],
    ["rpc", 240, () => limited.rpc("read", lobby.code)],
  ]) {
    await owner.query(
      "insert into arena.request_budget values($1,$2,now(),$3) on conflict(actor,bucket) do update set used=excluded.used",
      [uid, bucket, limit],
    );
    await assert.rejects(op(), /try again later/);
  }
  await owner.query(
    "update arena.request_budget set started=now()-interval '70 seconds' where actor=$1",
    [uid],
  );
  assert.equal((await limited.rpc("read", lobby.code)).code, lobby.code);
  console.log(
    "Access, hidden results, anonymous privileges, active membership, input boundaries, single submission and budgets passed",
  );
}
