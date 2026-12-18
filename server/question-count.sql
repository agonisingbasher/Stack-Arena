-- Quantidade de perguntas do anfitriao: 5, 10, 15 ou 20. Idempotente; aplicar depois de hardening.sql.
-- Clientes antigos (sem xN na acao create) continuam criando salas de 5 perguntas.
alter table public.rooms add column if not exists question_count integer not null default 5;
do $$ begin if not exists (select 1 from pg_constraint where conname='rooms_question_count_check') then alter table public.rooms add constraint rooms_question_count_check check (question_count in (5,10,15,20)); end if; end $$;
revoke update (question_count) on public.rooms from public, anon, authenticated;
do $$ declare c record; begin for c in select conname, conrelid::regclass::text as tbl from pg_constraint where conrelid in ('arena.rounds'::regclass,'arena.players'::regclass) and contype='c' and (pg_get_constraintdef(oid) like '%stage%' or pg_get_constraintdef(oid) like '%points%') loop execute format('alter table %s drop constraint %I',c.tbl,c.conname); end loop; end $$;
alter table arena.rounds add constraint rounds_stage_check check (stage between 1 and 20);
alter table arena.players add constraint players_points_check check (points between 0 and 20000);
create or replace function public.arena_play(action text, pin text default '', rid uuid default null, pick int default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid();
 k text;
 h uuid;
 expiry timestamptz;
 r arena.rounds;
 q arena.questions;
 ans smallint;
 roster jsonb;
 stamp timestamptz;
 launch timestamptz;
 next_q uuid;
 seat_no smallint;
 changed boolean:=false;
 by_position boolean;
 seconds_per_round integer;
 qcount integer:=5; chosen text:='mixed';
begin
 if me is null or action is null then raise exception 'auth required'; end if;
 if octet_length(action)>40 or octet_length(pin)>64 then raise exception 'invalid action'; end if;
 k:=upper(trim(pin));
 perform arena.charge('rpc',240);
 if action ~ '^create(_10|_20|_30)?(x(10|15|20))?:(db|arch|front|back|syntax)$' then
   chosen:=split_part(action,':',2);
   action:=split_part(action,':',1); qcount:=coalesce(substring(action from 'x(10|15|20)')::integer,5); action:=regexp_replace(action,'x(10|15|20)','');
 end if;
 if action in ('create','create_10','create_20','create_30') then
   seconds_per_round:=case action when 'create_10' then 10 when 'create_20' then 20 when 'create_30' then 30 else 5 end;
   perform arena.charge('create',4);
   delete from arena.request_budget where ctid in
     (select ctid from arena.request_budget where started<now()-interval '1 day' limit 64 for update skip locked);
   perform pg_advisory_xact_lock(hashtextextended(me::text,0));
   if exists(select from public.rooms where host=me and created_at>clock_timestamp()-interval '10 seconds')
     then raise exception 'try again later'; end if;
   insert into public.rooms(round_seconds,topic,question_count) values(seconds_per_round,chosen,qcount) returning code,host,expires_at,position_scoring into k,h,expiry,by_position;
   insert into arena.players(room,seat) values(k,1);
 else
   if action not in ('join','read','leave','start','answer','close') then raise exception 'invalid action'; end if;
   if action='join' then perform arena.charge('join',12); end if;
   if action<>'join' and not arena.member(k) then raise exception 'room unavailable'; end if;
   -- Serialize only within this room. Even a read refreshes lobby presence.
   select host,expires_at,round_seconds,topic,position_scoring,question_count into h,expiry,seconds_per_round,chosen,by_position,qcount from public.rooms where code=k for update;
   if h is null then raise exception 'room unavailable'; end if;
   if expiry<=clock_timestamp() then raise exception 'room expired'; end if;
 end if;
 -- Always lock in room -> round order. Test time only after acquiring both.
 select * into r from arena.rounds where room=k order by stage desc limit 1 for update;
 stamp:=clock_timestamp();
 if stamp>=expiry then raise exception 'room expired'; end if;
 if action='leave' then
   if r.id is null and h=me then
     update public.rooms set expires_at=stamp where code=k;
   elsif r.id is null then
     delete from arena.players where room=k and uid=me;
     update public.rooms set revision=revision+1 where code=k;
   else
     update arena.players set seen='-infinity',left_at=stamp
       where room=k and uid=me and left_at is null;
     changed:=found;
   end if;
   if r.id is null then return '{}'::jsonb; end if;
 end if;
 if r.id is null then
   if not exists(select from arena.players where room=k and uid=h and seen>stamp-interval '30 seconds')
   then raise exception 'room expired'; end if;
   delete from arena.players where room=k and uid<>h and seen<=stamp-interval '30 seconds';
   changed:=found;
 end if;
 -- Under the room lock, never hand out one seat to two tabs.
 if action='join' and arena.member(k) then raise exception 'session already joined'; end if;
 if action='join' then
   if r.id is not null then raise exception 'already started'; end if;
   select i into seat_no from generate_series(2,6) i where not exists
     (select from arena.players where room=k and seat=i) order by i limit 1;
   if seat_no is null then raise exception 'room full'; end if;
   insert into arena.players(room,seat) values(k,seat_no);
   changed:=true;
 elsif not arena.member(k) then raise exception 'room expired';
 end if;
 if action<>'leave' and exists(select from arena.players where room=k and uid=me and left_at is not null)
 then raise exception 'room unavailable'; end if;
 update arena.players set seen=stamp where room=k and uid=me and left_at is null and seen<stamp-interval '3 seconds';

 if action='start' then
   if h<>me or r.id is not null or (select count(*) from arena.players where room=k and seen>stamp-interval '15 seconds')<2
     then raise exception 'cannot start'; end if;
   if (select count(*) from arena.answer_keys keys join arena.questions item on item.id=keys.question where chosen='mixed' or item.topic=chosen)<qcount then raise exception 'question missing'; end if;
   delete from arena.players where room=k and uid<>h and seen<=stamp-interval '15 seconds';
   expiry:=stamp+interval '30 minutes';
   update public.rooms set expires_at=expiry where code=k;
   launch:=stamp+interval '2 seconds';
 elsif action='answer' then
   if r.id is null or rid is distinct from r.id or r.closed is not null or stamp<r.opens
     or stamp>=coalesce(r.close_at,r.deadline) or pick is null or pick not between 0 and 3
     then raise exception 'answer unavailable'; end if;
   insert into arena.answers(room,stage,choice,received) values(k,r.stage,pick,stamp)
     on conflict (room,stage,uid) do nothing;
   if not found then raise exception 'answer unavailable'; end if;
 end if;

 -- Schedule once. A duplicate answer/leave can never push the reveal back.
 if r.id is not null and r.closed is null and r.close_at is null
    and action in ('answer','leave') and stamp<r.deadline
    and not exists (
      select from arena.players p where p.room=k and p.left_at is null
       and not exists (select from arena.answers a where a.room=k and a.stage=r.stage and a.uid=p.uid)
    ) then
   update arena.rounds set close_at=least(r.deadline,stamp+interval '700 milliseconds')
    where id=r.id returning * into r;
   changed:=true;
 end if;

 -- One settlement path for both clocks. Reads let previous clients with
 -- deadline-only timers observe an early reveal via their ordinary polling.
 if r.id is not null and (action in ('read','leave') or (action='close' and r.id=rid)) then
   if r.closed is null and stamp>=coalesce(r.close_at,r.deadline) then
     update arena.players p set points=p.points+result.gain
     from arena.round_awards(r.id) result
     where p.room=k and p.uid=result.participant;
     update arena.rounds set closed=stamp where id=r.id returning * into r;
     changed:=true;
   elsif action='close' and r.stage<qcount and stamp>=r.closed+interval '4 seconds' then
     launch:=stamp+interval '500 milliseconds';
   end if;
 end if;
 if launch is not null then
   select ak.question into next_q from arena.answer_keys ak
    join arena.questions item on item.id=ak.question
    where (chosen='mixed' or item.topic=chosen)
      and not exists(select from arena.rounds old where old.room=k and old.question=ak.question)
    order by random() limit 1;
   if next_q is null then raise exception 'question missing'; end if;
   insert into arena.rounds(room,stage,question,opens,deadline)
     values(k,coalesce(r.stage,0)+1,next_q,launch,launch+make_interval(secs=>seconds_per_round)) returning * into r;
   changed:=true;
 end if;
 if changed then update public.rooms set revision=revision+1 where code=k; end if;
 if action='leave' then return '{}'::jsonb; end if;
 if r.closed is not null then select correct into ans from arena.answer_keys where question=r.question; end if;
 select jsonb_agg(jsonb_build_object('seat',seat,'name',coalesce(display_name,'Dev-'||seat),'avatar_id',avatar_id,'mine',uid=me,'online',seen>stamp-interval '15 seconds',
   'points',case when r.closed is not null then points end,
   'gain',case when r.closed is not null then coalesce(result.gain,0) end,
   'outcome',case when r.closed is not null then coalesce(result.outcome,'timeout') end,
   'arrival',case when r.closed is not null then result.arrival end)
   order by case when r.closed is not null then points end desc,seat)
 into roster from arena.players player
 left join arena.round_awards(case when r.closed is not null then r.id end) result on result.participant=player.uid
 where player.room=k;
 if r.id is not null and stamp>=r.opens then select * into q from arena.questions where id=r.question; end if;
 return jsonb_strip_nulls(jsonb_build_object(
   'version',4,'positionScoring',by_position,'topic',chosen,'seconds',seconds_per_round,'total',qcount,'code',k,'host',h=me,'players',roster,'round',r.id,'stage',r.stage,'expires',expiry,
   'opens',r.opens,'deadline',r.deadline,'closeAt',r.close_at,'now',stamp,'closed',r.closed,
   'next',case when r.stage<qcount then r.closed+interval '4 seconds' end,
   'pt',q.pt,'en',q.en,'options',q.options,'correct',ans,
   'answered',exists(select from arena.answers where room=k and stage=r.stage and uid=me)));
end $$;
revoke all on function public.arena_play(text,text,uuid,integer) from public,anon,authenticated;
grant execute on function public.arena_play(text,text,uuid,integer) to authenticated;

-- Preserve the four-argument API. Lock the same room through arena_play
-- before assigning a unique name and notifying subscribers in this transaction.
create or replace function public.arena_identity(action text,pin text,nickname text,icon int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  me uuid:=auth.uid();
  state jsonb;
  k text;
  base text;
  candidate text;
  n int:=1;
  suffix text;
begin
  if me is null then raise exception 'auth required'; end if;
  if octet_length(action)>40 or octet_length(pin)>64 or octet_length(nickname)>128 then raise exception 'invalid action'; end if;
  if action is null or (action not in ('join','profile') and
    action !~ '^create(_10|_20|_30)?(x(10|15|20))?(:(db|arch|front|back|syntax))?$')
    then raise exception 'invalid action'; end if;
  if icon is null or icon not between 1 and 12 then raise exception 'invalid avatar'; end if;
  base:=nullif(btrim(normalize(coalesce(nickname,''),NFC)),'');
  if base is not null and (char_length(base) not between 2 and 16 or
    base collate "C" !~ '^[a-zA-Z0-9À-ÖØ-öø-ÿŒœŸ ._-]+$' or
    base collate "C" !~ '[a-zA-Z0-9À-ÖØ-öø-ÿŒœŸ]') then
    raise exception 'invalid name';
  end if;
  if action='profile' then
    perform arena.charge('rpc',240);
    perform arena.charge('profile',12);
    k:=upper(trim(pin));
    if not arena.member(k) then raise exception 'room unavailable'; end if;
    perform 1 from public.rooms where code=k for update;
    if exists(select from arena.rounds where room=k) then raise exception 'already started'; end if;
  end if;
  state:=public.arena_play(case when action='profile' then 'read' else action end,pin);
  k:=state->>'code';
  candidate:=base;
  -- Reserve every automatic seat label, including seats not yet occupied.
  while candidate is not null and (lower(candidate) ~ '^dev-[1-6]$' or
    exists(select from arena.players p where p.room=k and p.uid<>me and lower(p.display_name)=lower(candidate))) loop
    n:=n+1;
    suffix:=' '||n;
    candidate:=rtrim(left(base,16-char_length(suffix)))||suffix;
  end loop;
  update arena.players set display_name=candidate,avatar_id=icon where room=k and uid=me;
  if not found then raise exception 'room unavailable'; end if;
  update public.rooms set revision=revision+1 where code=k;
  return public.arena_play('read',k);
end $$;
revoke all on function public.arena_identity(text,text,text,integer) from public,anon,authenticated;
grant execute on function public.arena_identity(text,text,text,integer) to authenticated;
commit;
