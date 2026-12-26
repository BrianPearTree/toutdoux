create schema td_private;
revoke all on schema td_private from public;
grant usage on schema td_private to authenticated;

create table public.td_members (
 id uuid primary key references auth.users on delete cascade,
 home uuid not null references auth.users on delete cascade,
 name text not null check(length(name) between 1 and 50)
);
create index on public.td_members(home);
create table public.td_invites (
 token uuid primary key default gen_random_uuid(),
 home uuid not null default auth.uid() references auth.users on delete cascade,
 expires timestamptz not null default now()+interval '7 days'
);
create index on public.td_invites(home);
create table public.td_tasks (
 id uuid primary key,
 home uuid not null references auth.users on delete cascade,
 owner uuid not null references auth.users on delete cascade,
 personal boolean not null,
 body jsonb not null
);
create index on public.td_tasks(home);
create index on public.td_tasks(owner);
create table public.td_ranks (
 id uuid primary key references public.td_members on delete cascade,
 home uuid not null,
 body jsonb not null
);
create index on public.td_ranks(home);

alter table public.td_members enable row level security;
alter table public.td_invites enable row level security;
alter table public.td_tasks enable row level security;
alter table public.td_ranks enable row level security;
revoke all on public.td_members,public.td_invites,public.td_tasks,public.td_ranks from anon,authenticated;
grant select on public.td_members,public.td_tasks,public.td_ranks to authenticated;
grant insert on public.td_tasks,public.td_ranks to authenticated;
grant update(body) on public.td_tasks,public.td_ranks to authenticated;
grant select,insert,delete on public.td_invites to authenticated;

create function td_private.house() returns uuid language sql stable security definer set search_path='' as $$
 select home from public.td_members where id=auth.uid()
$$;
create function td_private.enroll(nickname text, invitation uuid) returns void language plpgsql security definer set search_path='' as $$
declare h uuid:=auth.uid();
begin
 if h is null then raise exception 'Sign in first'; end if;
 if invitation is not null then
  delete from public.td_invites where token=invitation and expires>now() returning home into h;
  if h is null then raise exception 'Invalid or expired invitation'; end if;
 end if;
 insert into public.td_members values(auth.uid(),h,trim(nickname));
end $$;
create function public.td_join(nickname text, invitation uuid) returns void language sql security invoker set search_path='' as $$
 select td_private.enroll(nickname,invitation)
$$;
revoke execute on all functions in schema td_private from public,anon;
grant execute on all functions in schema td_private to authenticated;
revoke execute on function public.td_join from public,anon;
grant execute on function public.td_join to authenticated;

create policy members on public.td_members for select to authenticated using(home=(select td_private.house()));
create policy invitations on public.td_invites for all to authenticated using(home=(select auth.uid()) and home=(select td_private.house())) with check(home=(select auth.uid()) and home=(select td_private.house()));
create policy read_tasks on public.td_tasks for select to authenticated using(home=(select td_private.house()) and (not personal or owner=(select auth.uid())));
create policy add_tasks on public.td_tasks for insert to authenticated with check(home=(select td_private.house()) and owner=(select auth.uid()));
create policy edit_tasks on public.td_tasks for update to authenticated using(home=(select td_private.house()) and (not personal or owner=(select auth.uid()))) with check(home=(select td_private.house()) and (not personal or owner=(select auth.uid())));
create policy read_ranks on public.td_ranks for select to authenticated using(home=(select td_private.house()));
create policy add_ranks on public.td_ranks for insert to authenticated with check(home=(select td_private.house()) and id=(select auth.uid()));
create policy edit_ranks on public.td_ranks for update to authenticated using(home=(select td_private.house()) and id=(select auth.uid())) with check(home=(select td_private.house()) and id=(select auth.uid()));
