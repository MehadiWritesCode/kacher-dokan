# Password Reset

> Request a link by email, then choose a new password.

## Steps

1. `/forgot-password`: the user enters an email and passes Turnstile.
2. The app calls `resetPasswordForEmail(email, { redirectTo: /auth/callback?next=/reset-password, captchaToken })`.
3. The user opens the email link in the **same browser**.
4. `/auth/callback` exchanges the code for a session and redirects to `/reset-password`.
5. `/reset-password` checks the session, shows a strength meter, and calls `updateUser({ password })`.
6. A success screen links to the user's home page.

## Rules

| Rule | Detail |
|---|---|
| Resend cooldown | 60 seconds after sending |
| Link use | One time only. A second click shows "link expired" |
| Browser | Must be the same browser that requested it (PKCE code verifier is stored there) |
| New password | Same strength rules as sign-up |
| Privacy | The "sent" message does not reveal whether the email exists |

## Screens

| State | What the user sees |
|---|---|
| `checking` | Spinner |
| `ready` | New password form with strength meter and a match check |
| `expired` | "Link expired" with a button to request a new link |
| `done` | Success message and a continue button |

## Required Supabase setting

**Authentication > URL Configuration > Redirect URLs** must include `http://localhost:3000/**` (and the production URL). Without it Supabase sends the user to the Site URL (home page) instead of the callback.

## Google-only accounts

An account created only with Google has no password. The profile page offers "Create a password", which uses this same flow.

## Key files

- `app/(auth)/forgot-password/page.tsx`
- `app/(auth)/reset-password/page.tsx`
- `app/auth/callback/route.ts`

## Related docs

- [bot_protection.md](./bot_protection.md)
- [profile_settings.md](./profile_settings.md)
