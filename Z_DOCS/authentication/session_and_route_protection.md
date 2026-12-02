# Sessions and Route Protection

> Sessions live in cookies. `proxy.ts` refreshes them and redirects visitors who are not allowed on a page.

## Three Supabase clients

| Client | File | Used in |
|---|---|---|
| Browser | `lib/supabase/client.ts` | Client components |
| Server | `lib/supabase/server.ts` | Server components, route handlers |
| Proxy | `lib/supabase/middleware.ts` (`updateSession`) | `proxy.ts` |

All use the **publishable** key. Security comes from RLS, not from hiding the key.

## `proxy.ts`

Next.js 16 uses `proxy.ts` (the old name was `middleware.ts`). On each matching request it:

1. Reads the session cookie and calls `supabase.auth.getUser()` (verifies the token with the server, safer than reading the cookie only).
2. Writes refreshed cookies to the response.
3. Redirects when needed.

| Visitor | Path | Result |
|---|---|---|
| Not logged in | `/dashboard`, `/admin`, `/orders`, `/checkout`, `/messages`, `/profile` (and sub-paths) | Redirect to `/login?next=<path>` |
| Logged in | `/login`, `/signup` | Redirect to `/` |

The matcher skips static files, icons, images and the manifest.

## Role guards in layouts

Role checks happen in server layouts, because the proxy should not query the database on every request.

| Layout | Rule |
|---|---|
| `app/(site)/dashboard/layout.tsx` | Must be a `shopkeeper`, otherwise redirect to `/` |
| `app/(site)/admin/layout.tsx` | Must be an `admin`, otherwise redirect to `/` |

Pages such as `/orders/[id]` also redirect to login if there is no user.

## Open redirect protection

`safeNext(next)` accepts only paths that start with `/`, do not start with `//` and contain no backslash.

## Home page by role

`homeForRole(role)`:

| Role | Home |
|---|---|
| `admin` | `/admin/shops` |
| `shopkeeper` | `/dashboard` |
| `customer` | `/explore` |

## Defense in depth

Route guards improve user experience. The real protection is in the database: even if someone opens a hidden URL, RLS and RPC checks stop forbidden reads and writes.

## Related docs

- [roles_and_admin.md](./roles_and_admin.md)
- [../database/row_level_security.md](../database/row_level_security.md)
