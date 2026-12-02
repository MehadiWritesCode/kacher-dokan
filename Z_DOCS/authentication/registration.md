# Registration

> Create an account with email and password. The user chooses to be a customer or a shopkeeper.

## Screen

`/signup` shows:

1. Role selector: "I'm a customer" or "I'm a shopkeeper"
2. Google button
3. Full name, email, password
4. Live password strength meter and rule checklist
5. Turnstile widget
6. Sign up button (disabled until the password is strong and Turnstile passes)

## What happens

```mermaid
sequenceDiagram
  participant U as User
  participant P as Signup page
  participant A as Supabase Auth
  participant H as Auth Hook
  participant T as Trigger
  U->>P: Fill form + pass Turnstile
  P->>A: signUp(email, password, data{full_name, role}, captchaToken)
  A->>H: Before User Created
  H-->>A: Allow or block disposable email
  A->>T: Insert into auth.users
  T->>T: Create profiles row
  A-->>P: Session (or "check your email")
```

## Role handling

The page sends `role` in the user metadata. The `handle_new_user` trigger reads it:

| Metadata value | Profile role |
|---|---|
| `shopkeeper` | `shopkeeper` |
| anything else | `customer` |

`admin` can never be chosen at sign-up. See [roles_and_admin.md](./roles_and_admin.md).

## Validation

| Field | Rule |
|---|---|
| Full name | Required, trimmed, stored up to 80 characters |
| Email | Valid format, not a disposable domain |
| Password | At least 8 characters, lower and upper case, number, symbol, not a common word, not your own name or email |
| Turnstile | Required when a site key is set |

The same password rules are enforced again by Supabase password requirements.

## After sign-up

| Situation | Result |
|---|---|
| Email confirmation off | Session starts, redirect by role |
| Email confirmation on | "Check your email" screen. The link goes to `/auth/callback` |

## Error messages

| Supabase code or message | Shown text |
|---|---|
| `user_already_exists`, `email_exists` | An account with this email already exists |
| `weak_password` | Password is too weak |
| Message contains "disposable" | Temporary emails are not allowed |
| `captcha_failed` | Verification failed, try again |
| `over_request_rate_limit` | Too many attempts |

## Key files

- `app/(auth)/signup/page.tsx`
- `components/auth/PasswordStrength.tsx`
- `components/auth/TurnstileWidget.tsx`
- `lib/auth/password.ts`
- `supabase/migrations/001_init.sql` and `017_profile_settings.sql` (trigger)

## Related docs

- [login.md](./login.md)
- [bot_protection.md](./bot_protection.md)
