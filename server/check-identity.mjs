import assert from "node:assert/strict";
export async function identityTests({ player, anon }) {
  const [a, b, c, d] = await Promise.all([
    player(),
    player(),
    player(),
    player(),
  ]);
  const edit = async (user, action, pin, nickname, icon) =>
    (
      await user.c.query("select public.arena_identity($1,$2,$3,$4) as s", [
        action,
        pin,
        nickname,
        icon,
      ])
    ).rows[0].s;
  await assert.rejects(
    anon.query("select public.arena_identity('create','','Bob',1)"),
    { code: "42501" },
  );
  const mine = (s) => s.players.find((p) => p.mine);
  for (const n of [
    "x",
    "<script>",
    "12345678901234567",
    "\n",
    "---",
    "A\u200bB",
  ])
    await assert.rejects(edit(a, "create", "", n, 2), /invalid name/);
  for (const icon of [0, 13, null])
    await assert.rejects(
      edit(a, "create", "", "Alice", icon),
      /invalid avatar/,
    );
  const lobby = await edit(a, "create_20", "", "  João  ", 12);
  const { code } = lobby;
  assert.equal(mine(lobby).name, "João");
  assert.equal(mine(lobby).avatar_id, 12);
  await assert.rejects(edit(b, "profile", code, "Bob", 2), /room unavailable/);
  const joined = await Promise.all(
    [b, c].map((u) => edit(u, "join", code, "João", 5)),
  );
  assert.deepEqual(joined.map((s) => mine(s).name).sort(), [
    "João 2",
    "João 3",
  ]);
  const prev = await d.rpc("join", code);
  assert.equal(mine(prev).name, "Dev-4");
  assert.equal(mine(prev).avatar_id, 1);
  assert.equal(mine(await edit(b, "profile", code, "  ", 8)).name, "Dev-2");
  assert.equal(
    mine(await edit(c, "profile", code, "Dev-2", 9)).name,
    "Dev-2 2",
  );
  const name = "ABCDEFGHIJKLMNOP";
  await edit(b, "profile", code, name, 3);
  assert.equal(
    mine(await edit(c, "profile", code, name.toLowerCase(), 10)).name,
    "abcdefghijklmn 2",
  );
  await assert.rejects(b.c.query("update arena.players set avatar_id=1"), {
    code: "42501",
  });
  const live = await a.rpc("start", code);
  assert.equal(mine(live).name, "João");
  await assert.rejects(
    edit(a, "profile", code, "Changed", 4),
    /already started/,
  );
  assert.equal(mine(await b.rpc("read", code)).avatar_id, 3);
  console.log(
    "Profile validation, concurrency, suffixes, old clients, permissions and start lock passed",
  );
}
