-- Кілька категорій у товару. products.category_id залишається основною категорією (position = 0).
create table if not exists public.product_categories (
  product_id  uuid not null references public.products(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  position    int not null default 0,
  primary key (product_id, category_id)
);
create index if not exists product_categories_category_idx on public.product_categories(category_id);

-- Наявні товари переносимо з їхньою поточною (основною) категорією.
insert into public.product_categories (product_id, category_id, position)
select id, category_id, 0 from public.products
on conflict do nothing;

alter table public.product_categories enable row level security;

drop policy if exists "public read categories of visible products" on public.product_categories;
create policy "public read categories of visible products" on public.product_categories
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.is_visible));

grant select on public.product_categories to anon, authenticated;
grant all on public.product_categories to service_role;
