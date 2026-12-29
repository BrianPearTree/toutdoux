begin;
insert into auth.users(id) select ('00000000-0000-4000-8000-00000000000'||i)::uuid from generate_series(1,2) i;
insert into public.td_members select id, '00000000-0000-4000-8000-000000000001','Tester' from auth.users
 where id in ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002');
select set_config('test.private',token,true) from td_private.issue_voice_key('00000000-0000-4000-8000-000000000002','google');
select set_config('test.shared',token,true) from td_private.issue_voice_key('00000000-0000-4000-8000-000000000002','siri',true);
set local role anon;
do $$begin
 if public.td_voice_capture(current_setting('test.private'),'a','  Feed    cat ') <> 'Saved'
 then raise exception 'insert failed'; end if;
 if public.td_voice_capture(current_setting('test.private'),'a','Different title') <> 'Already saved'
 then raise exception 'retry failed'; end if;
 perform public.td_voice_capture(current_setting('test.shared'),'a','Shop');
 begin
   perform public.td_voice_capture(current_setting('test.shared'),'b',' ');
   raise exception 'empty accepted' using errcode='22000';
 exception when sqlstate 'P0001' then null; end;
end$$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$begin
 if (select count(*) from public.td_tasks)<>1 or not exists(select from public.td_tasks where body->>'title'='Shop' and not personal)
 then raise exception 'shared visibility'; end if;
end$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$begin
 if (select count(*) from public.td_tasks)<>2 or not exists(select from public.td_tasks where personal and body->>'title'='Feed cat')
 then raise exception 'private visibility'; end if;
end$$;
reset role;
delete from td_private.voice_keys where member='00000000-0000-4000-8000-000000000002';
set local role anon;
do $$begin
 perform public.td_voice_capture(current_setting('test.shared'),'c','Revoked');
 raise exception 'revoked key accepted';
exception when sqlstate '28000' then null; end$$;
rollback;
