# Tech Stack

> The tools used in Parar-Dokan and the reason for each choice.

| Area | Tool | Why |
|---|---|---|
| Framework | Next.js 16 (App Router, Turbopack) | Server components, routing, great Vercel support |
| Language | TypeScript | Safer code, generated database types |
| Styling | Tailwind CSS v4 | Fast UI work, design tokens as CSS variables |
| Icons | lucide-react | Consistent, tree-shakable icons |
| Fonts | Hind Siliguri, Noto Sans Bengali | Clean Bangla and Latin text, clear Bangla numerals |
| Database | Supabase Postgres | Relational data, RLS, RPC functions |
| Geo | PostGIS | Distance and radius queries |
| Auth | Supabase Auth | Email, Google, sessions, hooks |
| Realtime | Supabase Realtime | Live orders, chat and unread counts |
| Storage | Supabase Storage | Shop and product images |
| Maps | Leaflet + react-leaflet | Free, flexible map library |
| Map tiles | OpenStreetMap | Free tiles (see limits below) |
| Place search | Photon (fallback Nominatim) | Autocomplete suggestions from OpenStreetMap data |
| Bot protection | Cloudflare Turnstile | Free, privacy friendly CAPTCHA |
| AI | Groq API (OpenAI-compatible) | Fast responses, tool calling |
| Hosting | Vercel | Native Next.js hosting |

## Version notes

- Next.js 16 uses `proxy.ts` instead of `middleware.ts`.
- Tailwind runs through the `@tailwindcss/turbopack` loader configured in `next.config.ts`. There is no `postcss.config.mjs`.
- Cache Components and partial prefetching are **off**. The root layout reads a cookie for the language, which needs fully dynamic rendering.

## Free service limits to remember

| Service | Limit to watch |
|---|---|
| OpenStreetMap tiles | Not meant for heavy production traffic. Move to MapTiler, Stadia or similar before a big launch. |
| Photon / Nominatim | Fair-use public servers. Use a keyed provider for real traffic. |
| Groq | Free tier has per-minute and per-day limits. The app returns a friendly message on `429`. |
| Supabase | Default email sending is rate limited. Add your own SMTP for production. |

## Related docs

- [architecture.md](./architecture.md)
- [getting_started/environment_variables.md](./getting_started/environment_variables.md)
