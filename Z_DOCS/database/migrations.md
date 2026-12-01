# Migrations

> Ordered SQL files in `supabase/migrations/`. They are the history of the database.

## Files

| File | What it adds |
|---|---|
| `001_init` | Core tables, enums, profile trigger, `is_admin()` |
| `002_nearby_shops` | `nearby_shops`, first `place_order`, `set_shop_approval` |
| `003_rls` | Row Level Security, column grants, Realtime on `orders` |
| `004_auth_extras` | `become_shopkeeper()` |
| `005_security` | Disposable email table and Auth Hook function |
| `006_disposable_domains` | Large generated list of disposable domains |
| `007_shop_management` | `get_my_shop`, `save_my_shop`, `shop-images` bucket |
| `008_products` | Units, categories, constraints, `product-images` bucket |
| `009_get_shop` | Public `get_shop` |
| `010_orders` | Secure `place_order`, `cancel_my_order` |
| `011_shop_orders` | Customer name on orders, `set_order_status` |
| `012_admin_shops` | Review notes, `admin_list_shops`, `set_shop_review` |
| `013_addresses_chat` | Saved address functions, `search_products`, AI quota |
| `014_stock_hours_messages` | Stock counts, opening hours, customer-shop messaging |
| `015_chat_history` | "Delete for me" for conversations |
| `016_admin_users` | Optional admin manager (only if you installed it) |
| `017_profile_settings` | Name and phone constraints, safer signup trigger |

Your numbers may differ. The rule is the same: files run in alphabetical order.

## Add a new migration

1. Create the next numbered file, for example `018_my_change.sql`.
2. Write idempotent SQL where possible (`create or replace`, `if not exists`, `drop ... if exists`).
3. Preview and push:

```powershell
npx supabase db push --remote --dry-run
npx supabase db push --remote
```

4. Regenerate the types:

```powershell
cmd /c "npx supabase gen types typescript --remote > types\database.new.ts"
Get-Content types\database.new.ts -TotalCount 1
Move-Item types\database.new.ts types\database.ts -Force
```

## Rules

- **Never edit a migration that was already pushed.** Add a new one instead.
- **Never delete old migrations.** Functions such as `place_order` appear in several files on purpose. The latest one wins.
- If you change a function's return type, `drop function` first, then `create function`.
- If you change a function's argument list, drop the old signature to avoid two overloads.

## Why `--remote`

Recent Supabase CLI versions default to a local Docker database. The `--remote` flag targets the linked hosted project.

## Why write types to a temporary file

On Windows PowerShell, `>` can write an error message or the wrong encoding into the target file. Writing to `database.new.ts` first, checking line one, then moving it keeps `types/database.ts` safe.

## Types and nullable columns

Generated types for SQL functions that return `table (...)` mark every column as non-null. When a function can return null, the code uses a hand-written type (for example `AdminShop` in `types/index.ts`) and casts with `as unknown as`.

## Related docs

- [schema.md](./schema.md)
- [rpc_functions.md](./rpc_functions.md)
