# Environment Variables

> All configuration lives in `.env.local` (never committed). `.env.example` lists the names without values.

| Variable | Required | Public | Used for |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Yes | Supabase publishable key (`sb_publishable_...`) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | No | Yes | Cloudflare Turnstile widget. If empty, the widget is hidden |
| `GROQ_API_KEY` | For AI | **No** | AI assistant. If empty, the assistant shows "not available" |
| `GROQ_MODEL` | No | No | Model name. Default `llama-3.3-70b-versatile` |

## Rules

- `NEXT_PUBLIC_` variables are visible in the browser. Never put secrets in them.
- The Turnstile **secret key** is not an environment variable of this app. It is entered in the Supabase dashboard (Authentication > Attack Protection).
- Do not use a Supabase secret or `service_role` key anywhere in this project. It is not needed.
- After changing `.env.local`, restart `npm run dev`.

## Example

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxx
NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAA...
GROQ_API_KEY=gsk_xxxxx
GROQ_MODEL=llama-3.3-70b-versatile
```

## Where each value comes from

| Value | Where |
|---|---|
| Supabase URL and key | Project Settings > API Keys |
| Turnstile site key | Cloudflare dashboard > Turnstile > your widget |
| Groq key | console.groq.com |

## Production

Add the same variables in Vercel under **Settings > Environment Variables**. See [deployment.md](./deployment.md).

## Related docs

- [setup.md](./setup.md)
- [../authentication/bot_protection.md](../authentication/bot_protection.md)
