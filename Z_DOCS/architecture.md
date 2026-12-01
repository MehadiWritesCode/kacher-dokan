# Architecture

> A Next.js app on top of Supabase. The database is the source of truth. Every important rule is enforced in Postgres, not only in the browser.

## Big picture

```mermaid
flowchart LR
  Browser["Browser<br/>(React client components)"]
  Server["Next.js server<br/>(server components, route handlers)"]
  DB[("Supabase<br/>Postgres + PostGIS")]
  Auth["Supabase Auth"]
  Store["Supabase Storage<br/>(images)"]
  RT["Supabase Realtime"]
  LLM["Groq API<br/>(LLM)"]
  TS["Cloudflare Turnstile"]
  Map["OpenStreetMap tiles<br/>+ Photon search"]

  Browser -->|"supabase-js (RLS applies)"| DB
  Browser --> Auth
  Browser --> Store
  Browser <-->|"websocket"| RT
  Browser --> TS
  Browser --> Map
  Browser -->|"POST /api/chat"| Server
  Server -->|"user session"| DB
  Server -->|"tool calling"| LLM
  RT --- DB
```

## Layers

| Layer | Responsibility | Where |
|---|---|---|
| UI | Pages, forms, maps, chat | `app/`, `components/` |
| Client state | Cart, saved location, AI chat history, theme | `localStorage` via `lib/cart`, `lib/utils/location`, `lib/chat/history` |
| Server rendering | Auth-aware pages, SEO metadata | `app/(site)/**/page.tsx` |
| Route handler | AI chat endpoint | `app/api/chat/route.ts` |
| Session proxy | Refresh sessions, guard routes | `proxy.ts`, `lib/supabase/middleware.ts` |
| Data and rules | Tables, RLS, RPC functions, triggers | `supabase/migrations/` |
| Realtime | Live orders, messages, unread counts | Supabase Realtime on `orders`, `messages`, `conversations` |

## Design rules

1. **Writes go through RPC functions** for anything sensitive (orders, stock, approvals, messages, addresses). The browser cannot write those tables directly.
2. **Row Level Security (RLS)** limits reads. A user only sees their own orders, chats and addresses.
3. **Prices and stock come from the database.** The cart in the browser is only for display. `place_order()` recalculates everything.
4. **Location logic uses PostGIS.** Each shop stores its own delivery radius. The database decides if an address is in range.
5. **Bilingual by default.** All text lives in one typed dictionary for Bangla and English.
6. **No secrets in the browser.** Only the publishable Supabase key and the Turnstile site key are public.

## Main flows

### Browse and order

```mermaid
sequenceDiagram
  participant C as Customer
  participant B as Browser
  participant DB as Postgres
  participant S as Shopkeeper board

  C->>B: Pick location
  B->>DB: rpc nearby_shops(lat, lng)
  DB-->>B: shops that deliver here
  C->>B: Add items, open checkout
  B->>DB: rpc place_order(...)
  Note over DB: Validate, lock products,<br/>reduce stock, compute total
  DB-->>B: order id
  DB-->>S: Realtime event (new order)
  S->>DB: rpc set_order_status(...)
  DB-->>B: Realtime event (status changed)
```

### AI assistant

1. The browser sends the last messages and the saved location to `/api/chat`.
2. The server checks the login and the per-user quota.
3. The server calls the LLM with four tools. Tools run on the server with the user's own session, so RLS still applies.
4. For `add_to_cart`, the server validates the product and returns an *action*. The browser applies it to the local cart.

## Key decisions

| Decision | Reason |
|---|---|
| Supabase RPC instead of a custom API | Fewer moving parts, atomic transactions, rules next to the data |
| PostGIS `ST_DWithin` per shop radius | Each shop sets its own range, one query answers "who delivers to me" |
| Cart in `localStorage` | Works without login and keeps the database simple |
| `proxy.ts` | Next.js 16 renamed `middleware` to `proxy` |
| Tool calling for the assistant | Answers come from real data, not model guesses |
| Cookie-based language | No `/bn` or `/en` route prefixes needed |

## Related docs

- [folder_structure.md](./folder_structure.md)
- [database/schema.md](./database/schema.md)
- [operations/security_overview.md](./operations/security_overview.md)
