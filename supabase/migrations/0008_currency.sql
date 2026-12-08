-- Валюта товару: UAH (грн) або USD ($). Ціни фасувань мають ту саму валюту, що й товар.
alter table public.products add column if not exists currency text not null default 'UAH' check (currency in ('UAH', 'USD'));

-- Замовлення може містити товари в різних валютах: total = сума в грн, total_usd = сума в $.
alter table public.orders add column if not exists total_usd numeric(10,2) not null default 0;
alter table public.order_items add column if not exists currency text not null default 'UAH' check (currency in ('UAH', 'USD'));
