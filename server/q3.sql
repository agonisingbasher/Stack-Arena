-- Install once in a new Supabase project. A collision rolls back the installation.
begin;
create schema arena;
revoke all on schema arena from public, anon, authenticated;

-- Room metadata only. No score, question or answer in Realtime.
create table public.rooms (
 code text primary key default upper(left(replace(gen_random_uuid()::text,'-',''),10)),
 host uuid not null default auth.uid(),
 revision integer not null default 0,
 created_at timestamptz not null default clock_timestamp()
);
create index arena_room_host_created on public.rooms(host,created_at);
create table arena.players (
 room text references public.rooms on delete cascade,
 uid uuid not null default auth.uid(),
 seat smallint not null check (seat between 1 and 6),
 points int not null default 0 check(points between 0 and 1000),
 primary key(room,uid), unique(room,seat)
);
create table arena.questions (
 id uuid primary key default gen_random_uuid(),
 pt text not null check(length(trim(pt))>0),
 en text not null check(length(trim(en))>0),
 options text[] not null check(array_ndims(options)=1 and cardinality(options)=4 and array_lower(options,1)=1 and array_position(options,null) is null)
);
create table arena.answer_keys (
 question uuid primary key references arena.questions,
 correct smallint not null check(correct between 0 and 3)
);
create table arena.rounds (
 room text primary key references public.rooms on delete cascade,
 id uuid unique not null default gen_random_uuid(),
 question uuid not null references arena.answer_keys,
 opens timestamptz not null,
 deadline timestamptz not null,
 closed timestamptz
);
create table arena.answers (
 room text references arena.rounds on delete cascade,
 uid uuid not null default auth.uid(),
 choice smallint not null check(choice between 0 and 3),
 received timestamptz not null,
 primary key(room,uid), foreign key(room,uid) references arena.players
);
alter table public.rooms enable row level security;
alter table arena.players enable row level security;
alter table arena.questions enable row level security;
alter table arena.answer_keys enable row level security;
alter table arena.rounds enable row level security;
alter table arena.answers enable row level security;
revoke all on public.rooms from public,anon,authenticated;
revoke all on all tables in schema arena from public,anon,authenticated;
grant select on public.rooms to authenticated;

create function arena.member(k text) returns boolean language sql stable security definer
set search_path='' as $$
 select exists(select from arena.players where room=k and uid=auth.uid())
$$;
revoke all on function arena.member(text) from public,anon;
grant execute on function arena.member(text) to authenticated;
create policy participants on public.rooms for select to authenticated using (arena.member(code));

create function arena.score(ok boolean, ms integer, duplicate boolean)
returns int language sql immutable set search_path='' as $$
 select case when duplicate then null when ok and ms>=0 and ms<5000
 then 500 + (5000-ms)/10 else 0 end
$$;
revoke all on function arena.score(boolean,integer,boolean) from public,anon,authenticated;

create function public.arena_play(action text, pin text default '', rid uuid default null, pick int default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid();
 k text:=upper(trim(pin));
 h uuid;
 r arena.rounds;
 q arena.questions;
 ans smallint;
 roster jsonb;
 stamp timestamptz;
 n integer;
begin
 if me is null or action is null then raise exception 'auth required'; end if;
 if action='create' then
   perform pg_advisory_xact_lock(hashtextextended(me::text,0));
   if exists(select from public.rooms where host=me and created_at>clock_timestamp()-interval '10 seconds')
     then raise exception 'try again later'; end if;
   insert into public.rooms default values returning code,host into k,h;
   insert into arena.players(room,seat) values(k,1);
 else
   if action not in ('join','read','start','answer','close') then raise exception 'invalid action'; end if;
   if action<>'join' and not arena.member(k) then raise exception 'room unavailable'; end if;
   -- All mutations serialize on the same room, including answer vs close.
   if action='read' then
     select host into h from public.rooms where code=k and created_at>clock_timestamp()-interval '30 minutes';
   else
     select host into h from public.rooms where code=k and created_at>clock_timestamp()-interval '30 minutes' for update;
   end if;
   if h is null then raise exception 'room unavailable'; end if;
 end if;
 select * into r from arena.rounds where room=k;
 if action='join' and not arena.member(k) then
   select count(*) into n from arena.players where room=k;
   if n>=6 or r.id is not null then raise exception 'room unavailable'; end if;
   insert into arena.players(room,seat) values(k,n+1);
   update public.rooms set revision=revision+1 where code=k;
 elsif action='start' then
   if h<>me or r.id is not null or (select count(*) from arena.players where room=k)<2
     then raise exception 'cannot start'; end if;
   stamp:=clock_timestamp()+interval '2 seconds';
   insert into arena.rounds(room,question,opens,deadline)
     select k,question,stamp,stamp+interval '5 seconds' from arena.answer_keys order by random() limit 1 returning * into r;
   if not found then raise exception 'question missing'; end if;
   update public.rooms set revision=revision+1 where code=k;
 elsif action in ('answer','close') then
   if r.id is null or rid is distinct from r.id then raise exception 'invalid round'; end if;
   stamp:=clock_timestamp();
   if action='answer' then
     if r.closed is not null or stamp<r.opens or stamp>=r.deadline or pick is null or pick not between 0 and 3
       then raise exception 'answer unavailable'; end if;
     insert into arena.answers(room,choice,received) values(k,pick,stamp)
       on conflict (room,uid) do nothing;
   elsif r.closed is null and stamp>=r.deadline then
     update arena.players p set points=arena.score(a.choice=ak.correct,
       floor(extract(epoch from (a.received-r.opens))*1000)::int,false)
     from arena.answers a,arena.answer_keys ak
     where a.room=k and p.room=k and a.uid=p.uid and ak.question=r.question;
     update arena.rounds set closed=stamp where room=k returning * into r;
     update public.rooms set revision=revision+1 where code=k;
   end if;
 end if;
 stamp:=clock_timestamp();
 if r.closed is not null then
   select correct into ans from arena.answer_keys where question=r.question;
 end if;
 select jsonb_agg(jsonb_build_object('seat',seat,'mine',uid=me,
    'points',case when r.closed is not null then points end) order by case when r.closed is not null then points end desc,seat)
 into roster from arena.players where room=k;
 if r.id is not null and stamp>=r.opens then
   select * into q from arena.questions where id=r.question;
 end if;
 return jsonb_strip_nulls(jsonb_build_object(
   'code',k,'host',h=me,'players',roster,'round',r.id,
   'opens',r.opens,'deadline',r.deadline,'now',stamp,'closed',r.closed,
   'pt',q.pt,'en',q.en,'options',q.options,'correct',ans,
   'answered',exists(select from arena.answers where room=k and uid=me)));
end $$;
revoke all on function public.arena_play(text,text,uuid,integer) from public,anon,authenticated;
grant execute on function public.arena_play(text,text,uuid,integer) to authenticated;
alter publication supabase_realtime add table public.rooms;
commit;
