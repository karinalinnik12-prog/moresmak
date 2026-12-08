-- Фасування товарів: кілька варіантів (напр. «250 г», «1 кг») з окремою ціною.
-- Для товарів з фасуванням products.price = мінімальна ціна варіанта (синхронізує бот).
create table if not exists public.product_variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  label       text not null check (char_length(label) between 1 and 30),
  price       numeric(10,2) not null check (price > 0),
  created_at  timestamptz not null default now(),
  unique (product_id, label)
);
create index if not exists product_variants_product_idx on public.product_variants(product_id);

alter table public.product_variants enable row level security;

drop policy if exists "public read variants of visible products" on public.product_variants;
create policy "public read variants of visible products" on public.product_variants
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.is_visible));

grant select on public.product_variants to anon, authenticated;
grant all on public.product_variants to service_role;
