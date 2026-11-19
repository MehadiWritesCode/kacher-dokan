# 🏪 kacher-dokan (কাছের দোকান)

> Hyperlocal marketplace connecting neighborhood shops with nearby customers.
> Shops set their own delivery radius, and customers discover them on a map.

![Status](https://img.shields.io/badge/status-in%20development-orange)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostGIS-3ecf8e?logo=supabase&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-v4-38bdf8?logo=tailwindcss&logoColor=white)

**🔗 Live Demo:** _coming soon_

## 📄 License

[![License: AGPL v3](https://img.shields.io/badge/License-AGPLv3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)

Copyright © 2026 **Md. Mehadi Hasan**.

kacher-dokan is licensed under the [GNU Affero General Public License v3.0](./LICENSE) (AGPL-3.0-only), with additional attribution and naming terms under Section 7 of the AGPL-3.0. See the [NOTICE.md](./NOTICE.md) file for details.

## Created by **Md. Mehadi Hasan**.

---

## 💡 The Problem

Neighborhood shops (grocery, pharmacy, stationery, etc.) are where people actually buy daily essentials, but most of them have no online presence. Big delivery platforms don't cover every area and charge high commissions.

## ✅ The Solution

kacher-dokan lets local shopkeepers create a shop, list products, and define **how far they are willing to deliver**. Customers pick a location and instantly see only the shops that can deliver to them, as markers on a map.

---

## ✨ Features

### Everyone

- [x] Bangla / English language switch
- [x] Light / dark theme
- [x] Installable web app (manifest, add to home screen)
- [x] Email sign up / log in, Google sign-in, forgot / reset password
- [x] Role choice at sign up (customer or shopkeeper)

### Customers

- [x] Select location (GPS, map pin, or place search)
- [x] Map view with nearby shop markers (only shops whose delivery radius covers the user)
- [x] Shop page with products, search, and category filter
- [x] Single-shop cart and checkout (Cash on Delivery)
- [x] Saved delivery addresses
- [x] Live order status tracking, and cancel while the order is still pending
- [x] Direct messages with shops, with unread counter
- [x] AI shopping assistant (find products and nearby shops, Bangla and English)

### Shopkeepers

- [x] Shop registration with map location and shop image
- [x] Custom delivery radius (visualised as a circle on the map)
- [x] Opening hours and open / closed toggle
- [x] Product management (add / edit / delete, images, categories, units, stock count, in / out of stock)
- [x] Realtime new-order badge and sound alert
- [x] Order workflow: Accept / Reject → Out for Delivery → Delivered
- [x] Messages inbox for customer conversations

### Admin

- [x] Approve or reject new shops, with a review note
- [x] Pending shops counter in the navbar

### Roadmap

- [ ] bKash / SSLCommerz payment
- [ ] Reviews and ratings
- [ ] Sales analytics dashboard
- [ ] Offline support and push notifications (full PWA)

---

## 🧠 How the Core Feature Works

Each shop stores its location and its own `delivery_radius_m` in PostGIS. A customer sees a shop only if they fall **inside that shop's radius**:

```sql
select *
from shops
where is_approved = true
  and ST_DWithin(
    location,
    ST_SetSRID(ST_MakePoint(:customer_lng, :customer_lat), 4326)::geography,
    delivery_radius_m
  );
```

This is exposed as a Supabase RPC function (`nearby_shops`) and backed by a GIST index for fast geo queries.

---

## 🛠 Tech Stack

| Layer      | Technology                                           |
| ---------- | ---------------------------------------------------- |
| Framework  | Next.js 16 (App Router, Turbopack), React 19         |
| Language   | TypeScript                                           |
| Styling    | Tailwind CSS v4, lucide-react icons                  |
| Database   | Supabase (PostgreSQL + PostGIS)                      |
| Auth       | Supabase Auth (email + Google), Cloudflare Turnstile |
| Realtime   | Supabase Realtime                                    |
| Storage    | Supabase Storage (shop and product images)           |
| Maps       | Leaflet + React-Leaflet (OpenStreetMap)              |
| Geocoding  | Photon (OpenStreetMap data), limited to Bangladesh   |
| AI         | Groq API (Llama 3.3 70B by default)                  |
| Deployment | Vercel                                               |

---

## 🗂 Project Structure

```
kacher-dokan/
├── app/
│   ├── (auth)/             # login, signup, forgot / reset password
│   ├── (site)/             # layout with navbar, footer, chat widget
│   │   ├── explore/        # map + nearby shops
│   │   ├── shop/[id]/      # shop page
│   │   ├── cart/, checkout/
│   │   ├── orders/         # customer orders
│   │   ├── messages/       # customer / shop conversations
│   │   ├── dashboard/      # shopkeeper panel (shop, products, orders)
│   │   └── admin/          # shop approval
│   ├── api/chat/           # AI assistant endpoint
│   └── auth/callback/      # OAuth / email confirmation callback
├── components/             # admin, auth, cart, chat, map, messages, order,
│                           # product, shop, layout, ui
├── hooks/                  # cart, saved location, unread, pending orders, ...
├── lib/
│   ├── auth/, cart/, chat/ # auth helpers, cart store, AI prompt and tools
│   ├── i18n/               # en / bn dictionaries
│   ├── supabase/           # client, server, session helpers
│   └── utils/              # geo, geocode, format, hours, orders, ...
├── types/                  # shared + generated DB types
├── supabase/migrations/    # SQL schema, functions, RLS policies
├── scripts/                # license header tool, disposable-email list generator
└── proxy.ts                # session refresh and route protection
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project (enable the **PostGIS** extension)
- _(Optional)_ a [Groq](https://console.groq.com) API key for the AI assistant
- _(Optional)_ a [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) site key for captcha

### Installation

```bash
git clone https://github.com/MehadiWritesCode/kacher-dokan.git
cd kacher-dokan
npm install
```

### Environment variables

Copy the example file and fill in your keys:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
NEXT_PUBLIC_TURNSTILE_SITE_KEY=        # optional, enables captcha on auth forms
GROQ_API_KEY=                          # needed for the AI assistant
GROQ_MODEL=                            # optional, defaults to llama-3.3-70b-versatile
```

### Database setup

Run the SQL files in `supabase/migrations/` in order (Supabase SQL Editor), or link the project and push them with the Supabase CLI:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

| File                           | Purpose                               |
| ------------------------------ | ------------------------------------- |
| `001_init.sql`                 | Core tables                           |
| `002_nearby_shops.sql`         | PostGIS function and GIST index       |
| `003_rls.sql`                  | Row Level Security policies           |
| `004_auth_extras.sql`          | Profiles and auth extras              |
| `005_security.sql`             | Security hardening                    |
| `006_disposable_domains.sql`   | Blocked disposable email domains      |
| `007_shop_management.sql`      | Shop create / update functions        |
| `008_products.sql`             | Products                              |
| `009_get_shop.sql`             | Shop details function                 |
| `010_orders.sql`               | Orders and checkout                   |
| `011_shop_orders.sql`          | Shop-side order workflow              |
| `012_admin_shops.sql`          | Admin shop review                     |
| `013_addresses_chat.sql`       | Saved addresses and chat              |
| `014_stock_hours_messages.sql` | Stock, opening hours, direct messages |
| `015_chat_history.sql`         | AI chat quota and history             |

To use Google sign-in, enable the Google provider in Supabase Auth and add `<your-site-url>/auth/callback` as a redirect URL.

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command                               | What it does                                |
| ------------------------------------- | ------------------------------------------- |
| `npm run dev`                         | Start the dev server                        |
| `npm run build` / `npm start`         | Production build and server                 |
| `npm run lint`                        | Run ESLint                                  |
| `node scripts/add-header.mjs`         | Add the AGPL license header to source files |
| `node scripts/gen-disposable-sql.mjs` | Regenerate the disposable email domain SQL  |

---

## 🔐 Security

- Row Level Security (RLS) is enabled on all tables.
- Shopkeepers can only read and modify their own shop, products, and orders.
- Customers can only read their own orders and conversations.
- Orders, messages and status changes go through database functions that validate the caller and the allowed state transitions.
- Disposable email domains are blocked at sign up, and passwords are checked for strength.
- Optional Cloudflare Turnstile captcha on login, sign up and password reset.
- The AI assistant is rate limited per user.

---

## 📍 Status

This project is under active development. Checked items in the features list are implemented.

---

Built by [Md. Mehadi Hasan](https://github.com/MehadiWritesCode)
