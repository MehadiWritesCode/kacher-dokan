# Deployment

> Deploy to Vercel, then update every service that knows your domain.

## 1. Before you deploy

```powershell
npx tsc --noEmit
npm run lint
npm run build
```

All three must pass. Make sure `.env.local` is not tracked:

```powershell
git ls-files | Select-String -Pattern "^\.env"
```

Only `.env.example` should appear.

## 2. Vercel

1. Push the repository to GitHub.
2. In Vercel choose **Add New > Project** and import the repository.
3. Framework preset: **Next.js** (auto-detected).
4. Add the environment variables from [environment_variables.md](./environment_variables.md).
5. Deploy. Note the production URL, for example `https://parar-dokan.vercel.app`.

## 3. Update Supabase

| Setting | Value |
|---|---|
| Authentication > URL Configuration > Site URL | Your production URL |
| Redirect URLs | `https://<your-domain>/**` (keep `http://localhost:3000/**` for development) |

## 4. Update Google sign-in

In Google Cloud > Credentials > your OAuth client:

- Add your production origin under **Authorized JavaScript origins**.
- The redirect URI stays `https://<project-ref>.supabase.co/auth/v1/callback`.
- Move the consent screen out of **Testing** before real users sign in.

## 5. Update Turnstile

In the Cloudflare Turnstile widget, add the production hostname (for example `parar-dokan.vercel.app`).

## 6. Dashboard settings checklist

These settings are not in the code, so they are easy to forget:

- [ ] Auth Hook: **Before User Created** uses `hook_block_disposable_email`
- [ ] Password requirements: minimum 8, lowercase, uppercase, digits, symbols
- [ ] Rate limits for sign-up and sign-in set to a sensible value (10 to 15 per 5 minutes per IP)
- [ ] CAPTCHA protection enabled with the Turnstile **secret key**
- [ ] Email confirmation turned **on**
- [ ] Custom SMTP configured (the default sender is heavily rate limited)
- [ ] Realtime publication includes `orders`, `messages` and `conversations`

## 7. Smoke test on production

1. Sign up with a new email and confirm it.
2. Log in with Google.
3. Create a shop, approve it as admin, add a product.
4. Order as a customer and accept as the shopkeeper.
5. Open the app on a phone and install it from the browser menu.

## Cost and quota safety

- Set a spending or usage limit in your LLM provider console.
- The app limits AI use per user in the database (20 per 10 minutes, 100 per day).

## Related docs

- [../authentication/bot_protection.md](../authentication/bot_protection.md)
- [../operations/security_overview.md](../operations/security_overview.md)
