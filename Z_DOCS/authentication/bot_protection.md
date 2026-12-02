# Bot and Abuse Protection

> Four protections that work together: CAPTCHA, disposable email blocking, password strength and rate limits.

## 1. Cloudflare Turnstile

| Item | Detail |
|---|---|
| Widget | `components/auth/TurnstileWidget.tsx` (uses `@marsidev/react-turnstile`) |
| Where it appears | Login, sign up, forgot password, change password |
| Site key | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. If empty, the widget is hidden and not required |
| Secret key | Entered in Supabase: Authentication > Attack Protection > Turnstile |
| Verification | Supabase checks the token on the server, so scripts calling the API directly are also blocked |

After every attempt the widget is reset because a token works only once.

Turn on the Supabase CAPTCHA setting **last**, after the widget shows correctly. If you enable it too early, forms without a token will fail.

## 2. Disposable email blocking

| Part | Detail |
|---|---|
| Table | `blocked_email_domains` (no client access) |
| Function | `hook_block_disposable_email(event)` |
| Activation | Supabase > Authentication > Auth Hooks > **Before User Created** > Postgres function |
| Matching | Exact domain and subdomains (`a.mailinator.com`) |
| Big list | `scripts/gen-disposable-sql.mjs` downloads an open list and writes `006_disposable_domains.sql` |

Because the hook runs inside Supabase, it also protects direct API calls.

## 3. Password strength

Client rules (`lib/auth/password.ts`):

| Check | Required |
|---|---|
| Length | 8 or more |
| Lowercase, uppercase, number, symbol | All four |
| Not a common word or your own name or email | Yes |

The meter shows five levels. The submit button stays disabled until all rules pass. Set the same rules in Supabase **Password requirements** so the server enforces them too.

## 4. Rate limits

| Where | Limit |
|---|---|
| Supabase Auth | Sign-up and sign-in per IP (set 10 to 15 per 5 minutes) |
| Login form | 5 failures, then 30 seconds lock |
| Forgot password | 60 second resend cooldown |
| `place_order` | 5 orders per 10 minutes per user |
| `send_message` | 20 messages per minute per user |
| AI assistant | 20 requests per 10 minutes and 100 per day per user |

In Bangladesh many users share one mobile IP (CGNAT). Do not set the Supabase IP limits too low.

## Test it

1. Sign up with `test@mailinator.com`. It must be blocked.
2. Type `abc` as a password. The meter is red and the button disabled.
3. Fail the login five times. A 30 second countdown appears.
4. Call the Auth API without a captcha token. It must fail.

## Related docs

- [registration.md](./registration.md)
- [../operations/security_overview.md](../operations/security_overview.md)
