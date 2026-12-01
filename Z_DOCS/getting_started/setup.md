# Local Setup

> Run Parar-Dokan on your computer in about 20 minutes.

## Requirements

| Tool | Notes |
|---|---|
| Node.js 20 or newer | Check with `node -v` |
| npm | Comes with Node.js |
| Supabase account | Free plan is enough |
| Cloudflare account | For Turnstile (optional in development) |
| Google Cloud account | For Google sign-in (optional) |
| Groq account | For the AI assistant (optional) |

The Supabase CLI is used through `npx`. You do not need to install it.

## 1. Install

```powershell
git clone https://github.com/<your-username>/parar-dokan.git
cd parar-dokan
npm install
```

## 2. Create the Supabase project

1. Create a project at supabase.com.
2. Open **Database > Extensions** and enable **postgis**.
3. Copy the project URL and the **publishable** key from **Project Settings > API Keys**.

## 3. Set environment variables

```powershell
Copy-Item .env.example .env.local
```

Fill in `.env.local`. See [environment_variables.md](./environment_variables.md).

## 4. Create the database

Log in once and link the project:

```powershell
npx supabase login
npx supabase link --project-ref <your-project-ref>
```

Preview and push all migrations:

```powershell
npx supabase db push --remote --dry-run
npx supabase db push --remote
```

> In recent CLI versions `db push` targets a local Docker database by default. Always add `--remote` for your hosted project.

Generate TypeScript types (write to a temporary file first so a failure never empties the real file):

```powershell
cmd /c "npx supabase gen types typescript --remote > types\database.new.ts"
Get-Content types\database.new.ts -TotalCount 1
Move-Item types\database.new.ts types\database.ts -Force
```

The first line must be `export type Json =`.

## 5. Configure Supabase Auth

In the Supabase dashboard:

| Setting | Value |
|---|---|
| Authentication > URL Configuration > Site URL | `http://localhost:3000` |
| Redirect URLs | `http://localhost:3000/**` |
| Email provider | Turn **Confirm email** off while developing |

Optional but recommended: Google provider, the disposable-email Auth Hook, password requirements and CAPTCHA. See the [authentication docs](../authentication/overview.md).

## 6. Run

```powershell
npm run dev
```

Open `http://localhost:3000`. Always use `localhost`, not the network IP, so redirect URLs match.

## 7. Create test accounts

You need three accounts (one account has one role):

| Account | How |
|---|---|
| Shopkeeper | Sign up and choose "I'm a shopkeeper" |
| Customer | Sign up as customer |
| Admin | Sign up as customer, then run the SQL below |

Make an admin:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'admin@example.com')
  and role = 'customer';
```

## 8. Try the full flow

1. Shopkeeper: `/dashboard/shop` > create a shop (pin the map, set a radius).
2. Shopkeeper: `/dashboard/products` > add a product.
3. Admin: `/admin/shops` > approve the shop.
4. Customer: `/explore` > pick a location inside the radius > open the shop > add to cart > checkout.
5. Shopkeeper: `/dashboard/orders` > accept the order.

## Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (catches errors dev mode misses) |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type check |

## Related docs

- [environment_variables.md](./environment_variables.md)
- [../database/migrations.md](../database/migrations.md)
- [../operations/troubleshooting.md](../operations/troubleshooting.md)
