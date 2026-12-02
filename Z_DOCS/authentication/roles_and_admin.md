# Roles and Admin

> Each account has exactly one role. The role is stored in `profiles.role`.

## Roles

| Role | Can do |
|---|---|
| `customer` | Browse, order, message shops, use the AI assistant |
| `shopkeeper` | Manage one shop, products and orders, message customers |
| `admin` | Approve, reject and suspend shops, see owner contact details |

## How a role is assigned

| Role | Assigned by |
|---|---|
| customer | Default at sign-up |
| shopkeeper | Choice at sign-up, or `become_shopkeeper()` after Google sign-up |
| admin | Only by SQL, run by someone with database access |

Clients cannot write `profiles.role`. The profile update grant covers only `full_name` and `phone`.

## Make an admin

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'person@example.com')
  and role = 'customer';
```

`and role = 'customer'` prevents promoting a shopkeeper by mistake.

## Remove an admin

Check that another admin remains first:

```sql
select count(*) from public.profiles where role = 'admin';

update public.profiles
set role = 'customer'
where id = (select id from auth.users where email = 'person@example.com')
  and role = 'admin';
```

## List admins

```sql
select u.email, p.full_name
from public.profiles p
join auth.users u on u.id = p.id
where p.role = 'admin';
```

## Why one role per account

A person who owns a shop and also buys things should use two accounts. This keeps rules simple: the cart is hidden for shopkeepers and admins, shop owners cannot order from their own shop, and admin power stays separate from daily use.

## What each role sees in the navbar

| Role | Links |
|---|---|
| Guest | Find shops, cart |
| Customer | Find shops, My orders, messages, cart |
| Shopkeeper | Dashboard, My shop, Products, Orders, messages |
| Admin | Shop approvals |

## Security advice

- Use a strong, unique password for admin accounts.
- Keep the number of admins small.
- An in-app admin manager (migration `016_admin_users`) is optional. SQL is the recommended way.

## Related docs

- [session_and_route_protection.md](./session_and_route_protection.md)
- [../features/admin_panel.md](../features/admin_panel.md)
