-- Нові проєкти Supabase не видають доступ до таблиць автоматично.
-- Публічно читається лише каталог (і лише рядки, дозволені RLS-політиками).
grant usage on schema public to anon, authenticated, service_role;

grant select on public.categories     to anon, authenticated;
grant select on public.products       to anon, authenticated;
grant select on public.product_images to anon, authenticated;

-- Бот і функція замовлень працюють через service_role.
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
