-- Знижка: стара ціна (показується закресленою, якщо вона більша за поточну).
alter table public.products add column if not exists old_price numeric(10,2) check (old_price is null or old_price > 0);

-- «Ціна тижня»: позначка, за якою товар потрапляє в окремий блок на головній.
alter table public.products add column if not exists is_deal boolean not null default false;
