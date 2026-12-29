-- Apply once after schema.sql, as the database owner.
begin;
create table td_private.voice_keys (
  id uuid primary key default gen_random_uuid(),
  digest bytea unique not null,
  member uuid not null references public.td_members on delete cascade,
  source text not null check (source in ('google','siri')),
  personal boolean not null,
  zone text not null,
  last_import timestamptz
);
create table td_private.voice_receipts (
  member uuid not null references public.td_members on delete cascade,
  source text not null,
  event_hash bytea not null,
  primary key(member,source,event_hash)
);
revoke all on td_private.voice_keys, td_private.voice_receipts from public, anon, authenticated;

-- Admin only. Return the raw token just once.
create function td_private.issue_voice_key(member_id uuid, provider text, shared boolean default false,
  tz text default 'America/Los_Angeles')
returns table(key_id uuid, token text) language plpgsql set search_path='' as $$
declare secret text := gen_random_uuid()::text || gen_random_uuid()::text;
begin
  perform timezone(tz, now());
  return query
    insert into td_private.voice_keys as k(digest,member,source,personal,zone)
    values(sha256(convert_to(secret,'UTF8')),member_id,provider,not shared,tz)
    returning k.id, secret;
end $$;
revoke all on function td_private.issue_voice_key from public,anon,authenticated;

create function public.td_voice_capture(access_key text,event_id text,task_title text)
returns text language plpgsql security definer set search_path='' as $$
declare k td_private.voice_keys%rowtype;
        title text := btrim(regexp_replace(task_title,'[[:space:]]+',' ','g'));
begin
  select * into k from td_private.voice_keys
   where digest=sha256(convert_to(access_key,'UTF8')) for update;
  if not found or octet_length(access_key)<>72 then
    raise exception 'Invalid voice key' using errcode='28000';
  end if;
  if coalesce(length(title),0) not between 1 and 180
     or coalesce(octet_length(btrim(event_id)),0) not between 1 and 2048 then
    raise exception 'Provide an event ID and a title of 1–180 characters';
  end if;
  insert into td_private.voice_receipts values(k.member,k.source,sha256(convert_to(event_id,'UTF8')))
    on conflict do nothing;
  if not found then return 'Already saved'; end if;
  insert into public.td_tasks(id,home,owner,personal,body)
    select gen_random_uuid(),m.home,m.id,k.personal,jsonb_build_object(
      'title',title,'cat','General','done',false,'subs','[]'::jsonb,
      'createdDay',to_char(timezone(k.zone,now()),'YYYY-MM-DD'),'_version',gen_random_uuid())
    from public.td_members m where m.id=k.member;
  if not found then raise exception 'Missing membership'; end if;
  update td_private.voice_keys set last_import=now() where id=k.id;
  return 'Saved';
end $$;
revoke all on function public.td_voice_capture from public;
grant execute on function public.td_voice_capture to anon, authenticated;
commit;
