# Authentication Overview

> Supabase Auth handles identity. The app adds bot protection, roles and route guards on top.

## Methods

| Method | Notes |
|---|---|
| Email and password | Strong password required, optional email confirmation |
| Google | One click, role choice for shopkeepers |

## Pages and routes

| Route | File | Purpose |
|---|---|---|
| `/signup` | `app/(auth)/signup/page.tsx` | Create an account |
| `/login` | `app/(auth)/login/page.tsx` | Log in |
| `/forgot-password` | `app/(auth)/forgot-password/page.tsx` | Ask for a reset link |
| `/reset-password` | `app/(auth)/reset-password/page.tsx` | Set a new password |
| `/auth/callback` | `app/auth/callback/route.ts` | Finish OAuth, email confirmation and reset links |
| `/profile` | `app/(site)/profile/page.tsx` | Change name, phone and password |

## Shared code

| File | Purpose |
|---|---|
| `lib/supabase/client.ts`, `server.ts`, `middleware.ts` | The three Supabase clients |
| `proxy.ts` | Refreshes the session and guards routes |
| `lib/auth/redirect.ts` | `safeNext()`, `homeForRole()`, `resolveHome()` |
| `lib/auth/errors.ts` | Maps Supabase error codes to translated messages |
| `lib/auth/password.ts` | Password strength rules |
| `lib/auth/captcha.ts` | `captchaEnabled` flag |
| `components/auth/*` | Layout, strength meter, Turnstile widget, form parts |

## Overall flow

```mermaid
flowchart TD
  A[User opens /signup or /login] --> B{Method}
  B -->|Email| C[Form + Turnstile]
  B -->|Google| D[Google consent]
  C --> E[Supabase Auth]
  D --> E
  E --> F[Auth Hook blocks disposable emails]
  F --> G[Trigger creates profile row]
  G --> H[Session cookie set]
  H --> I{Role}
  I -->|customer| J[/explore]
  I -->|shopkeeper| K[/dashboard]
  I -->|admin| L[/admin/shops]
```

## Security layers

| Layer | Protects against |
|---|---|
| Turnstile CAPTCHA | Bots and credential stuffing |
| Auth Hook | Disposable email sign-ups |
| Password rules | Weak passwords |
| Supabase rate limits and client cooldowns | Brute force |
| Role in database, not in the browser | Privilege escalation |
| `safeNext()` | Open redirect attacks |

## Related docs

- [registration.md](./registration.md)
- [login.md](./login.md)
- [bot_protection.md](./bot_protection.md)
- [session_and_route_protection.md](./session_and_route_protection.md)
