# 🏪 kacher-dokan (পাড়ার দোকান)

> Hyperlocal marketplace connecting neighborhood shops with nearby customers.
> Shops set their own delivery radius, and customers discover them on a map.

![Status](https://img.shields.io/badge/status-in%20development-orange)
![Next.js](https://img.shields.io/badge/Next.js-App%20Router-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostGIS-3ecf8e?logo=supabase&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-CSS-38bdf8?logo=tailwindcss&logoColor=white)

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

### Customers

- [ ] Sign up / log in
- [ ] Select location (GPS, map pin, or search)
- [ ] Map view with nearby shop markers (only shops whose delivery radius covers the user)
- [ ] Shop page with products, search, and category filter
- [ ] Single-shop cart and checkout (Cash on Delivery)
- [ ] Live order status tracking

### Shopkeepers

- [ ] Shop registration with map location
- [ ] Custom delivery radius (visualised as a circle on the map)
- [ ] Product management (add / edit / mark out of stock)
- [ ] Realtime new-order notifications
- [ ] Order workflow: Accept → Out for Delivery → Delivered
- [ ] Open / closed toggle

### Admin

- [ ] Approve or reject new shops

### Roadmap

- [ ] bKash / SSLCommerz payment
- [ ] Reviews and ratings
- [ ] Sales analytics dashboard
- [ ] PWA support for shopkeepers
- [ ] Bangla / English language toggle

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

| Layer      | Technology                              |
| ---------- | --------------------------------------- |
| Framework  | Next.js (App Router)                    |
| Language   | TypeScript                              |
| Styling    | Tailwind CSS                            |
| Database   | Supabase (PostgreSQL + PostGIS)         |
| Auth       | Supabase Auth                           |
| Realtime   | Supabase Realtime                       |
| Storage    | Supabase Storage                        |
| Maps       | Leaflet + React-Leaflet (OpenStreetMap) |
| Deployment | Vercel                                  |

---

## 🗂 Project Structure

```
kacher-dokan/
├── app/
│   ├── (auth)/             # login, signup
│   ├── explore/            # map + nearby shops
│   ├── shop/[id]/          # shop page
│   ├── cart/, checkout/
│   ├── orders/             # customer orders
│   ├── dashboard/          # shopkeeper panel
│   ├── admin/              # shop approval
│   └── api/
├── components/             # map, shop, product, cart, order, layout, ui
├── lib/supabase/           # client, server, middleware helpers
├── hooks/                  # useGeolocation, useRealtimeOrders
├── types/                  # shared + generated DB types
├── supabase/migrations/    # SQL schema, functions, RLS policies
└── middleware.ts
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (enable the **PostGIS** extension)

### Installation

```bash
git clone https://github.com/YOUR_USERNAME/kacher-dokan.git
cd kacher-dokan
npm install
```

### Environment variables

Copy the example file and fill in your Supabase keys:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### Database setup

Run the SQL files in `supabase/migrations/` in order (Supabase SQL Editor or CLI):

1. `001_init.sql`: tables
2. `002_nearby_shops.sql`: PostGIS function and index
3. `003_rls.sql`: Row Level Security policies

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 🔐 Security

- Row Level Security (RLS) is enabled on all tables.
- Shopkeepers can only read and modify their own shop, products, and orders.
- Customers can only read their own orders.

---

## 📍 Status

This project is under active development. Checked items in the features list are implemented.

---

## 📄 License

MIT

---

Built by [YOUR NAME](https://github.com/YOUR_USERNAME)
