# Folder Structure

> Where everything lives. The project uses the Next.js App Router without a `src` folder.

```
parar-dokan/
├── app/                      Routes and layouts
│   ├── layout.tsx            Root layout: fonts, theme script, language provider
│   ├── globals.css           Tailwind + design tokens (colors, shadows, utilities)
│   ├── manifest.ts           PWA manifest
│   ├── (auth)/               Pages without the main navbar
│   │   ├── login/
│   │   ├── signup/
│   │   ├── forgot-password/
│   │   └── reset-password/
│   ├── auth/callback/        OAuth, email-confirm and reset-link handler
│   ├── api/chat/             AI assistant endpoint
│   └── (site)/               Pages with navbar, footer and assistant
│       ├── layout.tsx
│       ├── page.tsx          Home
│       ├── explore/          Nearby shops map
│       ├── shop/[id]/        Public shop page
│       ├── cart/
│       ├── checkout/
│       ├── orders/           Customer orders (+ [id])
│       ├── messages/         Inbox (+ [id] thread)
│       ├── profile/          Profile settings
│       ├── dashboard/        Shopkeeper area (shop, products, orders)
│       └── admin/            Admin area (shops)
├── components/
│   ├── admin/                Shop approval UI
│   ├── auth/                 Auth layout, password meter, Turnstile
│   ├── cart/                 Cart, checkout, saved addresses
│   ├── chat/                 AI assistant widget
│   ├── layout/               Navbar and footer
│   ├── map/                  Leaflet maps and place search
│   ├── messages/             Customer and shop chat
│   ├── order/                Order tracking and the shopkeeper board
│   ├── product/              Product forms, cards and grid
│   ├── profile/              Profile and password forms
│   ├── providers/            Language provider
│   ├── shop/                 Shop form, info, hours, radius slider
│   └── ui/                   Small reusable parts (Modal, Switch, Avatar...)
├── hooks/                    React hooks (cart, location, unread counts...)
├── lib/
│   ├── auth/                 Redirect helpers, error messages, password rules
│   ├── cart/                 Cart storage logic
│   ├── chat/                 AI prompt, tools, history, cart actions
│   ├── constants/            Product units and categories
│   ├── i18n/                 Dictionaries and locale helpers
│   ├── supabase/             Browser, server and proxy clients
│   └── utils/                Formatting, geo, geocoding, images, sound...
├── public/
│   ├── icons/                Favicons and PWA icons
│   └── images/               Logos and page images
├── scripts/                  Helper scripts (disposable email list generator)
├── supabase/
│   └── migrations/           Ordered SQL files (schema, RLS, functions)
├── types/
│   ├── database.ts           Generated Supabase types
│   └── index.ts              Hand-written shared types
├── Z_DOCS/                   This documentation
├── proxy.ts                  Session refresh and route guard
├── next.config.ts            Turbopack + Tailwind loader, image hosts
├── package.json
└── README.md
```

## Route groups

| Group | Purpose |
|---|---|
| `(auth)` | Login, signup and reset pages. They use their own split layout (`AuthShell`). |
| `(site)` | Everything else. The layout adds the navbar, footer and AI assistant. |

Parentheses do not appear in the URL. `app/(site)/explore/page.tsx` is `/explore`.

## Where to put new code

| You are adding... | Put it in |
|---|---|
| A new page | `app/(site)/<name>/page.tsx` |
| A reusable UI part | `components/ui/` |
| A feature component | `components/<feature>/` |
| A shared helper | `lib/utils/` |
| A React hook | `hooks/` |
| Text for the UI | `lib/i18n/dictionaries.ts` (both languages) |
| A database change | New file in `supabase/migrations/` |

## Notes

- Some files from the first scaffold may still be empty placeholders. They are safe to delete.
- `types/database.ts` is generated. Do not edit it by hand. See [database/migrations.md](./database/migrations.md).
