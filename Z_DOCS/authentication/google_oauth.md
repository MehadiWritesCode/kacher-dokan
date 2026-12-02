# Google Sign-In

> One-click login with a Google account.

## Setup

### Google Cloud

1. Create a project and configure the **OAuth consent screen** (External).
2. Create **Credentials > OAuth client ID > Web application**.
3. Authorized JavaScript origins: `http://localhost:3000` and your production URL.
4. Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
5. Copy the client ID and secret.

### Supabase

1. **Authentication > Providers > Google**: enable and paste the client ID and secret.
2. **Authentication > URL Configuration**: Site URL and Redirect URLs must include your app (`http://localhost:3000/**`).

While the consent screen is in **Testing**, add your Gmail addresses as test users.

## Flow

```mermaid
sequenceDiagram
  participant U as User
  participant B as Browser
  participant G as Google
  participant S as Supabase
  participant C as /auth/callback
  U->>B: Click "Continue with Google"
  B->>G: signInWithOAuth(redirectTo=/auth/callback?next&role)
  G->>S: Consent + code
  S->>C: Redirect with ?code
  C->>S: exchangeCodeForSession(code)
  C->>S: rpc become_shopkeeper() if role=shopkeeper
  C->>B: Redirect to next or role home
```

## The `role` parameter

On the signup page the user may choose "shopkeeper" before clicking Google. The button adds `role=shopkeeper` to the callback URL. After the session is created, the callback calls `become_shopkeeper()`.

That function only changes a `customer` to `shopkeeper`. It never creates an admin, and it does nothing for existing shopkeepers or admins.

## Profile data

The `handle_new_user` trigger uses `full_name` or Google's `name` for the profile. The Google avatar comes from `user_metadata.avatar_url` or `picture` and is shown by the `Avatar` component (`referrerPolicy="no-referrer"` avoids blocked images).

## Common problems

| Problem | Fix |
|---|---|
| `redirect_uri_mismatch` | The redirect URI in Google must match exactly the Supabase callback URL |
| Returns to `/?code=...` and stays | Redirect URLs in Supabase do not include your site |
| "Access blocked" | Add your account as a test user |
| No avatar | Account was created earlier with email. Metadata is not overwritten |

## Key files

- `components/ui/GoogleButton.tsx`
- `app/auth/callback/route.ts`
- `supabase/migrations/004_auth_extras.sql`

## Related docs

- [login.md](./login.md)
- [roles_and_admin.md](./roles_and_admin.md)
