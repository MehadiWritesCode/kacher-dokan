# Parar-Dokan Documentation

Parar-Dokan (পাড়ার দোকান) is a hyperlocal marketplace. Neighborhood shops list products and set their own delivery range. Customers find nearby shops on a map and order with cash on delivery.

This folder explains how the project works. Every file is short and focused on one topic.

## Start here

| Document | What you will learn |
|---|---|
| [architecture.md](./architecture.md) | How the whole system fits together |
| [folder_structure.md](./folder_structure.md) | What every folder and file is for |
| [tech_stack.md](./tech_stack.md) | The tools we use and why |

## Getting started

| Document | Topic |
|---|---|
| [setup.md](./getting_started/setup.md) | Run the project on your computer |
| [environment_variables.md](./getting_started/environment_variables.md) | Every environment variable |
| [deployment.md](./getting_started/deployment.md) | Deploy to Vercel and configure services |

## Database

| Document | Topic |
|---|---|
| [schema.md](./database/schema.md) | Tables, columns and relationships |
| [migrations.md](./database/migrations.md) | The SQL migration files |
| [rpc_functions.md](./database/rpc_functions.md) | Database functions the app calls |
| [row_level_security.md](./database/row_level_security.md) | Who can read and write each table |
| [storage.md](./database/storage.md) | Image buckets and upload rules |

## Authentication

| Document | Topic |
|---|---|
| [overview.md](./authentication/overview.md) | Auth methods and the big picture |
| [registration.md](./authentication/registration.md) | Sign up with email |
| [login.md](./authentication/login.md) | Log in with email |
| [google_oauth.md](./authentication/google_oauth.md) | Sign in with Google |
| [password_reset.md](./authentication/password_reset.md) | Forgot and reset password |
| [bot_protection.md](./authentication/bot_protection.md) | Turnstile, disposable emails, rate limits |
| [session_and_route_protection.md](./authentication/session_and_route_protection.md) | Sessions, proxy and page guards |
| [profile_settings.md](./authentication/profile_settings.md) | Change name, phone and password |
| [roles_and_admin.md](./authentication/roles_and_admin.md) | Customer, shopkeeper and admin roles |

## Features

| Document | Topic |
|---|---|
| [shop_setup.md](./features/shop_setup.md) | Create and edit a shop |
| [opening_hours.md](./features/opening_hours.md) | Weekly schedule and automatic open/closed |
| [products_and_stock.md](./features/products_and_stock.md) | Products, units, categories and stock counts |
| [explore_map.md](./features/explore_map.md) | Find nearby shops on a map |
| [shop_page.md](./features/shop_page.md) | The public shop page |
| [cart.md](./features/cart.md) | The shopping cart |
| [checkout_and_saved_addresses.md](./features/checkout_and_saved_addresses.md) | Checkout and saved addresses |
| [customer_orders.md](./features/customer_orders.md) | Order tracking and cancellation |
| [shopkeeper_orders.md](./features/shopkeeper_orders.md) | The live order board |
| [admin_panel.md](./features/admin_panel.md) | Approve and suspend shops |
| [messaging.md](./features/messaging.md) | Customer and shop chat |
| [ai_assistant.md](./features/ai_assistant.md) | The AI shopping assistant |

## Frontend

| Document | Topic |
|---|---|
| [i18n.md](./frontend/i18n.md) | Bangla and English |
| [theming_and_ui.md](./frontend/theming_and_ui.md) | Dark mode, design tokens, responsive rules |
| [components.md](./frontend/components.md) | Reusable components and hooks |
| [pwa_and_branding.md](./frontend/pwa_and_branding.md) | Icons, manifest and install |

## Operations

| Document | Topic |
|---|---|
| [security_overview.md](./operations/security_overview.md) | All security measures in one place |
| [testing.md](./operations/testing.md) | Checks and a manual test checklist |
| [troubleshooting.md](./operations/troubleshooting.md) | Common problems and fixes |
| [roadmap.md](./operations/roadmap.md) | What is done and what is next |

## Conventions used in these docs

- File paths are relative to the project root.
- "Shopkeeper" means a user with the `shopkeeper` role. "Customer" means the `customer` role.
- "RPC" means a Postgres function called from the app with `supabase.rpc(...)`.
- Migration file numbers can differ in your repository. Always check `supabase/migrations/`.
