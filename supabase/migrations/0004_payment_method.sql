-- Спосіб оплати, який обрав клієнт: cash-on-pickup | cod | card-transfer.
alter table public.orders add column if not exists payment_method text;
