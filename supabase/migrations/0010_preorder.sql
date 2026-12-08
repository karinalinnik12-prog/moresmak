-- Ознака «Під замовлення»: на сайті показується замість «В наявності». Замовляти такий товар можна.
alter table public.products add column if not exists is_preorder boolean not null default false;
