create table public.td_planner (
 home uuid not null references auth.users on delete cascade,
 id text not null check (id = 'prefs' or id ~ '^shop:[0-9a-f-]{36}$' or id ~ '^meal:[0-9]{4}-[0-9]{2}-[0-9]{2}:(Breakfast|Lunch|Dinner)$'),
 body jsonb not null check(jsonb_typeof(body)='object'),
 primary key (home,id)
);
alter table public.td_planner enable row level security;
revoke all on public.td_planner from public,anon,authenticated;
grant select,insert,delete,update(body) on public.td_planner to authenticated;
create policy household_plans on public.td_planner for all to authenticated
using(home=(select td_private.house())) with check(home=(select td_private.house()));
