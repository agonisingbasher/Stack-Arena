import assert from "node:assert/strict";
export async function checkBank(db, lint) {
  // Use a separate fixture without any production prompts or keys.
  await db.query(`
    create schema fixture;
    create table fixture.questions as
    select i as id, (array['arch','db','back','front','syntax'])[1+(i/100)] as topic,
      'PT'||i as pt, 'EN'||i as en, array['A','B','C','D'] as options
    from generate_series(0,499) i;
    create table fixture.answer_keys as select id as question,id%4 as correct from fixture.questions;
  `);
  const check = () => db.query(lint.replaceAll("arena.", "fixture."));
  await check();
  for (const [mutation, error] of [
    ["update fixture.questions set pt='PT1' where id=0", /repeated/],
    ["update fixture.questions set options[1]='D'", /option/],
    ["update fixture.answer_keys set correct=1", /distribution/],
    ["update fixture.questions set options[id%4+1]='Long string'", /bias/],
  ]) {
    await db.query("begin");
    try {
      await db.query(mutation);
      await assert.rejects(check(), error);
    } finally {
      await db.query("rollback");
    }
  }
  await db.query("drop schema fixture cascade");
}
