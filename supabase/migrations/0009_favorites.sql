-- Обране клієнта: зберігається в кабінеті й доступне на будь-якому пристрої після входу.
create table if not exists public.favorites (
  user_id    uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

alter table public.favorites enable row level security;

drop policy if exists "own favorites select" on public.favorites;
create policy "own favorites select" on public.favorites
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "own favorites insert" on public.favorites;
create policy "own favorites insert" on public.favorites
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "own favorites delete" on public.favorites;
create policy "own favorites delete" on public.favorites
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.favorites to authenticated;
grant all on public.favorites to service_role;
