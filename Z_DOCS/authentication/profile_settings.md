# Profile Settings

> Every user can change their name, mobile number and password at `/profile`.

## What the page shows

| Section | Content |
|---|---|
| Account card | Avatar, name, email, role badge, sign-in methods (Email, Google) |
| Personal details | Full name and mobile number |
| Change password | Current password, new password with strength meter, confirmation |

Google-only accounts have no password, so the password form is replaced by a "Create a password" button that opens the reset flow.

## Personal details

| Field | Rule |
|---|---|
| Name | 2 to 80 characters |
| Mobile | Optional. Bangla digits and `+88` are accepted. Stored as `01XXXXXXXXX` |

The form updates `profiles` directly. This is allowed because the database grants `update` only on `full_name` and `phone`. The `role` column cannot be changed. After saving, `router.refresh()` updates the navbar name.

DB constraints (`017_profile_settings`) also check the name length and the phone format.

## Password change

1. Verify the **current** password with `signInWithPassword` (Turnstile token included).
2. Call `updateUser({ password })`.
3. Call `signOut({ scope: "others" })` to end all other sessions.

| Rule | Detail |
|---|---|
| Wrong current password | Shows an error. 5 failures lock the form for 30 seconds |
| Weak new password | Blocked by the meter and the button |
| New equals old | Rejected |
| Success | Other devices are signed out, this one stays signed in |

## Why re-check the current password

If someone finds a logged-in browser, they cannot silently change the password without knowing the old one.

## Not included yet

Changing email and deleting the account. Both need extra verification and data cleanup rules.

## Key files

- `app/(site)/profile/page.tsx`
- `components/profile/ProfileForm.tsx`
- `components/profile/PasswordForm.tsx`
- `lib/utils/format.ts` (`normalizePhone`)

## Related docs

- [password_reset.md](./password_reset.md)
- [bot_protection.md](./bot_protection.md)
