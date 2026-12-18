-- Read-only checks. No prompt, option or key is returned, even on failure.
do $lint$
begin
 if (select count(*) from arena.questions) <> 500 or
    (select count(*) from arena.answer_keys) <> 500 or
    (select count(*) from arena.questions q join arena.answer_keys a on a.question=q.id) <> 500 or
    exists (select from arena.questions where topic is null or topic not in ('arch','db','back','front','syntax')) or
    (select count(*) from (
        select q.topic,a.correct from arena.questions q join arena.answer_keys a on a.question=q.id
        where a.correct between 0 and 3 group by q.topic,a.correct having count(*)=25
     ) balanced) <> 20 then
   raise exception 'Unexpected bank size or answer distribution';
 end if;
 if exists (select from arena.questions q where
     cardinality(q.options)<>4 or
     (select count(distinct nullif(btrim(o),'')) from unnest(q.options) o)<>4) or
    (select count(distinct nullif(regexp_replace(lower(pt),'[^[:alnum:]_]','','g'),'')) from arena.questions)<>500 or
    (select count(distinct nullif(regexp_replace(lower(en),'[^[:alnum:]_]','','g'),'')) from arena.questions)<>500 then
   raise exception 'Missing or repeated text or option';
 end if;
 if (select count(*) from arena.questions q join arena.answer_keys a on a.question=q.id
     where length(q.options[a.correct+1]) > (select max(length(o)) from unnest(q.options) with ordinality u(o,i) where i<>a.correct+1)) > 170 or
    (select avg(length(q.options[a.correct+1])) from arena.questions q join arena.answer_keys a on a.question=q.id)
     > 1.15*(select avg(length(o)) from arena.questions q,unnest(q.options) o) then
   raise exception 'Length bias in answer options';
 end if;
end $lint$;
