-- МОРЕ & СМАК: схема бази даних.
-- Виконується один раз у Supabase (SQL Editor або `supabase db push`).

create extension if not exists pgcrypto;

-- ───────── Каталог ─────────
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  menu_name   text not null,
  emoji       text not null default '🛒',
  image_url   text,
  sort_order  int  not null default 0
);

create table if not exists public.products (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null,
  note         text,
  description  text,
  category_id  uuid not null references public.categories(id) on update cascade,
  price        numeric(10,2) not null check (price >= 0),
  unit         text not null default 'кг',
  in_stock     boolean not null default true,
  is_visible   boolean not null default true,
  is_new       boolean not null default true,
  is_popular   boolean not null default false,
  created_at   timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category_id);

-- До 2 фото на товар (position 0 і 1).
create table if not exists public.product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  url         text not null,
  position    smallint not null default 0 check (position between 0 and 1),
  unique (product_id, position)
);

-- ───────── Замовлення ─────────
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  number          text not null unique,
  created_at      timestamptz not null default now(),
  status          text not null default 'new',
  customer_name   text not null,
  customer_phone  text not null,
  delivery_method text not null check (delivery_method in ('pickup','nova-poshta')),
  pickup_date     date,
  np_city         text,
  np_branch       text,
  comment         text,
  total           numeric(10,2) not null
);

create table if not exists public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  product_id  uuid references public.products(id) on delete set null,
  name        text not null,
  unit        text not null,
  price       numeric(10,2) not null,
  qty         int not null check (qty > 0)
);

-- ───────── Налаштування, адміністратори бота, сесії діалогів ─────────
create table if not exists public.settings (
  key    text primary key,
  value  jsonb not null
);

create table if not exists public.bot_admins (
  chat_id    bigint primary key,
  role       text not null default 'admin' check (role in ('owner','admin')),
  added_at   timestamptz not null default now()
);

create table if not exists public.bot_sessions (
  chat_id     bigint primary key,
  state       text not null,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

-- Початковий власник бота.
insert into public.bot_admins (chat_id, role) values (323695923, 'owner')
on conflict (chat_id) do nothing;

-- Початкові категорії.
insert into public.categories (slug, name, menu_name, emoji, sort_order) values
  ('moreprodukty',   'Морепродукти',                  'Морепродукти',  '🦐', 1),
  ('ikra',           'Ікра',                          'Ікра',          '🥣', 2),
  ('ryba',           'Риба',                          'Риба',          '🐟', 3),
  ('napivfabrykaty', 'Напівфабрикати',                'Напівфабрикати','🥟', 4),
  ('kovbasy',        'Ковбаси та м’ясні вироби',      'Ковбаси',       '🌭', 5),
  ('syry',           'Сири та молочні продукти',      'Сири',          '🧀', 6),
  ('sousy-olii',     'Соуси та олія',                 'Соуси та олія', '🫒', 7),
  ('bakaliia',       'Бакалія та консервація',        'Бакалія',       '🥫', 8),
  ('inshe',          'Інше',                          'Інше',          '🎁', 9)
on conflict (slug) do nothing;

-- ───────── RLS ─────────
-- Усі таблиці закриті. Публічно читається лише каталог.
-- Бот і функція створення замовлення працюють із service role (RLS обходиться).
alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.product_images enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.settings       enable row level security;
alter table public.bot_admins     enable row level security;
alter table public.bot_sessions   enable row level security;

create policy "public read categories" on public.categories
  for select to anon, authenticated using (true);

create policy "public read visible products" on public.products
  for select to anon, authenticated using (is_visible);

create policy "public read images of visible products" on public.product_images
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.is_visible));

-- ───────── Сховище фото ─────────
-- Публічний bucket: читання за URL, запис лише через service role.
insert into storage.buckets (id, name, public)
values ('product-photos', 'product-photos', true)
on conflict (id) do nothing;
