# Login

> Email and password, or Google. Redirects the user to the right home page for their role.

## Screen

`/login` shows the Google button, email and password fields, a "Forgot password?" link and Turnstile.

## Flow

1. The user submits the form.
2. `supabase.auth.signInWithPassword({ email, password, options: { captchaToken } })`
3. On success the app reads the role from `profiles` and redirects.
4. On failure the Turnstile token is reset (tokens work only once).

## Where the user lands

| Condition | Destination |
|---|---|
| A safe `?next=` path is present | That path |
| Role `admin` | `/admin/shops` |
| Role `shopkeeper` | `/dashboard` |
| Role `customer` | `/explore` |

`?next=` is accepted only if it starts with `/`, does not start with `//` and has no backslash (`safeNext()` in `lib/auth/redirect.ts`).

## Brute force protection

| Layer | Rule |
|---|---|
| Client | After 5 failed attempts the button locks for 30 seconds |
| Turnstile | Required on every attempt |
| Supabase | Per-IP rate limits (dashboard setting) |

## Error messages

| Code | Shown text |
|---|---|
| `invalid_credentials` | Incorrect email or password |
| `email_not_confirmed` | Please confirm your email first |
| `captcha_failed` | Verification failed |
| Callback failure (`?error=auth`) | Google sign-in failed |

## Log out

The navbar menu calls `supabase.auth.signOut()`, then goes to `/` and refreshes server data.

## Key files

- `app/(auth)/login/page.tsx`
- `hooks/useCooldown.ts`
- `lib/auth/redirect.ts`, `lib/auth/errors.ts`
- `components/layout/NavbarClient.tsx` (logout)

## Related docs

- [google_oauth.md](./google_oauth.md)
- [password_reset.md](./password_reset.md)
- [session_and_route_protection.md](./session_and_route_protection.md)
