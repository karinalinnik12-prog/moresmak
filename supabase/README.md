# Бекенд «МОРЕ & СМАК» (Supabase + Telegram-бот)

Токени й ключі **не** записуються в код і не комітяться. Файл `.env.local` у `.gitignore`.

## 1. Проєкт Supabase
1. supabase.com → New project (безкоштовний тариф підходить).
2. SQL Editor → вставити вміст `migrations/0001_init.sql` → Run; потім так само `0002_grants.sql`, `0003_deal_discount.sql` і `0004_payment_method.sql` (спосіб оплати замовлення), `0005_hidden_to_out_of_stock.sql` і `0006_customer_accounts.sql` (кабінет клієнта: `user_id` у замовленнях і політики доступу) і `0007_product_variants.sql` (фасування товарів).
3. Project Settings → API: скопіювати **Project URL** і **anon public** ключ у `more-i-smak/.env.local`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=...
   ```
   `service_role` ключ нікуди не копіюється: Supabase сам передає його функціям.

## 2. Функції та секрети (у каталозі more-i-smak)
```
npx supabase login
npx supabase link --project-ref <ref з URL проєкту>
npx supabase secrets set TELEGRAM_BOT_TOKEN=<токен від BotFather> TELEGRAM_WEBHOOK_SECRET=<довільний довгий рядок, напр. 40 випадкових символів>
npx supabase functions deploy telegram-bot --no-verify-jwt
npx supabase functions deploy create-order --no-verify-jwt
```

## 3. Webhook Telegram
Підставте свої значення й відкрийте в браузері один раз (або виконайте curl):
```
https://api.telegram.org/bot<ТОКЕН>/setWebhook?url=https://<ref>.supabase.co/functions/v1/telegram-bot&secret_token=<TELEGRAM_WEBHOOK_SECRET>
```

## 4. Користування ботом
`/add` додати товар (назва → категорія → ціна → одиниця → уточнення → до 2 фото → підтвердження),
`/list` товари (ціна, сховати/показати, видалити), `/admins`, `/admin_add <id>`, `/admin_remove <id>` (власник).
Власник за замовчуванням: Telegram ID 323695923 (запис у `bot_admins`).
Нові замовлення надходять усім адміністраторам бота.
