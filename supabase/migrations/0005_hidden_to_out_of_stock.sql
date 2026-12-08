-- Кнопка «Сховати» в боті замінена на «Немає в наявності» (in_stock).
-- Раніше сховані товари показуємо на сайті як «Немає в наявності».
update public.products set in_stock = false, is_visible = true where is_visible = false;
