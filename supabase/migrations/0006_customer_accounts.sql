-- Кабінет клієнта: замовлення, зроблені після входу, прив'язуються до користувача.
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;
create index if not exists orders_user_id_idx on public.orders(user_id);

-- Клієнт бачить лише свої замовлення й позиції. Гостьові замовлення (user_id is null) недоступні публічно.
drop policy if exists "own orders" on public.orders;
create policy "own orders" on public.orders
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "own order items" on public.order_items;
create policy "own order items" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

grant select on public.orders, public.order_items to authenticated;
