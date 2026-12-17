-- Apply once after topics. No data changes, no question seed.
begin;
set local lock_timeout='5s';
create or replace function public.arena_play(action text, pin text default '', rid uuid default null, pick int default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid();
 k text:=upper(trim(pin));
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
 seconds_per_round integer;
 chosen text:='mixed';
begin
 if me is null or action is null then raise exception 'auth required'; end if;
 if action ~ '^create(_10|_20|_30)?:(db|arch|front|back|syntax)$' then
   chosen:=split_part(action,':',2);
   action:=split_part(action,':',1);
 end if;
 if action in ('create','create_10','create_20','create_30') then
   seconds_per_round:=case action when 'create_10' then 10 when 'create_20' then 20 when 'create_30' then 30 else 5 end;
   perform pg_advisory_xact_lock(hashtextextended(me::text,0));
   if exists(select from public.rooms where host=me and created_at>clock_timestamp()-interval '10 seconds')
     then raise exception 'try again later'; end if;
   insert into public.rooms(round_seconds,topic) values(seconds_per_round,chosen) returning code,host,expires_at into k,h,expiry;
   insert into arena.players(room,seat) values(k,1);
 else
   if action not in ('join','read','leave','start','answer','close') then raise exception 'invalid action'; end if;
   if action<>'join' and not arena.member(k) then raise exception 'room unavailable'; end if;
   -- Serialize only within this room. Even a read refreshes lobby presence.
   select host,expires_at,round_seconds,topic into h,expiry,seconds_per_round,chosen from public.rooms where code=k for update;
   if h is null then raise exception 'room unavailable'; end if;
   if expiry<=clock_timestamp() then raise exception 'room expired'; end if;
 end if;
 stamp:=clock_timestamp();
 select * into r from arena.rounds where room=k order by stage desc limit 1;
 if action='leave' then
   if r.id is null and h=me then
     update public.rooms set expires_at=stamp where code=k;
   elsif r.id is null then
     delete from arena.players where room=k and uid=me;
     update public.rooms set revision=revision+1 where code=k;
   else
     update arena.players set seen='-infinity' where room=k and uid=me;
   end if;
   return '{}'::jsonb;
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
 update arena.players set seen=stamp where room=k and uid=me and seen<stamp-interval '3 seconds';

 if action='start' then
   if h<>me or r.id is not null or (select count(*) from arena.players where room=k and seen>stamp-interval '15 seconds')<2
     then raise exception 'cannot start'; end if;
   if (select count(*) from arena.answer_keys keys join arena.questions item on item.id=keys.question where chosen='mixed' or item.topic=chosen)<5 then raise exception 'question missing'; end if;
   delete from arena.players where room=k and uid<>h and seen<=stamp-interval '15 seconds';
   expiry:=stamp+interval '30 minutes';
   update public.rooms set expires_at=expiry where code=k;
   launch:=stamp+interval '2 seconds';
 elsif action='answer' then
   if r.id is null or rid is distinct from r.id or r.closed is not null or stamp<r.opens
     or stamp>=r.deadline or pick is null or pick not between 0 and 3
     then raise exception 'answer unavailable'; end if;
   insert into arena.answers(room,stage,choice,received) values(k,r.stage,pick,stamp)
     on conflict (room,stage,uid) do nothing;
 elsif action='close' and r.id is not null and r.id=rid then
   if r.closed is null and stamp>=r.deadline then
     update arena.players p set points=p.points+arena.score(a.choice=ak.correct,
       floor(extract(epoch from (a.received-r.opens))*1000)::int,false,seconds_per_round)
     from arena.answers a,arena.answer_keys ak
     where a.room=k and a.stage=r.stage and p.room=k and a.uid=p.uid and ak.question=r.question;
     update arena.rounds set closed=stamp where id=r.id returning * into r;
     changed:=true;
   elsif r.stage<5 and stamp>=r.closed+interval '3 seconds' then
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
 if r.closed is not null then select correct into ans from arena.answer_keys where question=r.question; end if;
 select jsonb_agg(jsonb_build_object('seat',seat,'mine',uid=me,'online',seen>stamp-interval '15 seconds',
   'points',case when r.closed is not null then points end,
   'gain',case when r.closed is not null then coalesce(result.gain,0) end,
   'outcome',case when r.closed is not null then coalesce(result.outcome,'timeout') end,
   'arrival',result.arrival)
   order by case when r.closed is not null then points end desc,seat)
 into roster from arena.players player
 left join (
   select a.uid as participant,
     arena.score(a.choice=ans,floor(extract(epoch from (a.received-r.opens))*1000)::int,false,seconds_per_round) as gain,
     case when a.choice=ans then 'hit' else 'miss' end as outcome,
     case when a.choice=ans then rank() over (partition by (a.choice=ans) order by a.received) end as arrival
   from arena.answers a
   where r.closed is not null and a.room=k and a.stage=r.stage
 ) result on result.participant=player.uid
 where player.room=k;
 if r.id is not null and stamp>=r.opens then select * into q from arena.questions where id=r.question; end if;
 return jsonb_strip_nulls(jsonb_build_object(
   'version',4,'topic',chosen,'seconds',seconds_per_round,'code',k,'host',h=me,'players',roster,'round',r.id,'stage',r.stage,'expires',expiry,
   'opens',r.opens,'deadline',r.deadline,'now',stamp,'closed',r.closed,
   'next',case when r.stage<5 then r.closed+interval '3 seconds' end,
   'pt',q.pt,'en',q.en,'options',q.options,'correct',ans,
   'answered',exists(select from arena.answers where room=k and stage=r.stage and uid=me)));
end $$;
revoke all on function public.arena_play(text,text,uuid,integer) from public,anon,authenticated;
grant execute on function public.arena_play(text,text,uuid,integer) to authenticated;
commit;
