create table public.td_push (
  member uuid not null default auth.uid() references public.td_members(id) on delete cascade,
  endpoint text not null check(length(endpoint) <= 2048),
  keys jsonb not null check(octet_length(keys::text)<1024),
  zone text not null check(length(zone)<=80),
  last_sent date,
  primary key(member,endpoint)
);
alter table public.td_push enable row level security;
revoke all on public.td_push from public, anon, authenticated;
grant select,delete on public.td_push to authenticated;
grant insert(member,endpoint,keys,zone), update(member,endpoint,keys,zone) on public.td_push to authenticated;
create policy own_device on public.td_push to authenticated
 using(member=auth.uid()) with check(member=auth.uid());

-- Only a trusted scheduled process can claim deliveries.
create function public.td_claim_meals() returns table(member_id uuid,url text,subscription_keys jsonb,day_key text)
language sql security definer set search_path='' as $$
  with due as (
    select d.member,d.endpoint,timezone(z.name,now()) as local_time,p.body
    from public.td_push d join pg_catalog.pg_timezone_names z on z.name=d.zone
    join public.td_members m on m.id=d.member
    join public.td_planner p on p.home=m.home and p.id='prefs'
    where p.body->>'remind'='true' and (p.body#>>'{sections,meal}') is distinct from 'false'
  )
  update public.td_push d set last_sent=due.local_time::date
  from due where d.member=due.member and d.endpoint=due.endpoint
    and (d.last_sent is null or d.last_sent<due.local_time::date)
    and due.body->>'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    and to_char(due.local_time,'HH24:MI') >= due.body->>'time'
  returning d.member,d.endpoint,d.keys,to_char(d.last_sent,'YYYY-MM-DD')
$$;
revoke all on function public.td_claim_meals() from public,anon,authenticated;
