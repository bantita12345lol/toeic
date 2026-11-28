-- TOEIC All-in-One: sync table for Supabase
-- Run once in Supabase → SQL Editor → New query → paste everything → Run.
-- Safe to run again. Each account can only read and write its own rows (Row Level Security).

create table if not exists public.kv (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  path       text        not null,
  doc        jsonb,
  deleted    boolean     not null default false,
  client_ts  bigint      not null default 0,
  seq        bigint      not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, path)
);
create index if not exists kv_user_seq on public.kv (user_id, seq);

create sequence if not exists public.kv_seq;

create or replace function public.kv_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  new.seq := nextval('public.kv_seq');
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists kv_touch on public.kv;
create trigger kv_touch before insert or update on public.kv
  for each row execute function public.kv_touch();

alter table public.kv enable row level security;
drop policy if exists "kv select own" on public.kv;
drop policy if exists "kv insert own" on public.kv;
drop policy if exists "kv update own" on public.kv;
drop policy if exists "kv delete own" on public.kv;
create policy "kv select own" on public.kv for select to authenticated using (user_id = auth.uid());
create policy "kv insert own" on public.kv for insert to authenticated with check (user_id = auth.uid());
create policy "kv update own" on public.kv for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "kv delete own" on public.kv for delete to authenticated using (user_id = auth.uid());

revoke all on public.kv from anon;
grant select, insert, update, delete on public.kv to authenticated;
grant usage on sequence public.kv_seq to authenticated;

-- push many documents at once; an older edit never overwrites a newer one
create or replace function public.push_docs(docs jsonb) returns integer
language plpgsql security invoker set search_path = public as $$
declare r jsonb; n integer := 0;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  for r in select * from jsonb_array_elements(docs) loop
    insert into public.kv as k (user_id, path, doc, deleted, client_ts)
    values (auth.uid(), r->>'path', r->'doc', coalesce((r->>'deleted')::boolean, false), coalesce((r->>'client_ts')::bigint, 0))
    on conflict (user_id, path) do update
      set doc = excluded.doc, deleted = excluded.deleted, client_ts = excluded.client_ts
      where k.client_ts <= excluded.client_ts;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.push_docs(jsonb) from public, anon;
grant execute on function public.push_docs(jsonb) to authenticated;
