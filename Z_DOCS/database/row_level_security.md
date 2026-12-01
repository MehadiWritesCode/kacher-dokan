# Row Level Security

> RLS is on for every table. Column grants add a second layer for sensitive fields.

## Principle

- Reading is limited by policies.
- Writing sensitive data is done only through RPC functions (`security definer`).
- The browser uses the publishable key, so the database must defend itself.

## Per table

| Table | Who can read | Who can write |
|---|---|---|
| `profiles` | Owner, admins | Owner can update only `full_name` and `phone` (column grant). `role` is never writable by clients |
| `shops` | Approved shops: everyone. Unapproved: owner and admins | Owner can change basic columns. `is_approved`, `review_note` and `reviewed_at` are not writable |
| `shop_hours` | Everyone | `save_my_shop` only |
| `products` | Public for approved shops. Owner and admins always | Shop owner (policy checks shop ownership) |
| `addresses` | Owner | `save_my_address`, `delete_my_address`, `set_default_address` |
| `orders` | Customer, shop owner, admins | No direct writes. `place_order`, `set_order_status`, `cancel_my_order` |
| `order_items` | Customer, shop owner, admins | `place_order` only |
| `conversations` | Customer and the shop owner of that chat | Functions only |
| `messages` | Participants, and only messages newer than their own "cleared" time | `send_message` only |
| `blocked_email_domains` | Nobody (client) | Migrations only |
| `chat_usage` | Nobody (client) | `consume_chat_quota` |
| `role_changes` | Nobody (client) | Admin role functions |

## Storage policies

Users can insert, read and delete files only inside a folder named after their own user id. Public read is enabled so customers can see images. See [storage.md](./storage.md).

## How to verify

Open the browser console as a normal user and try a forbidden write:

```js
// Expect a permission error
await supabase.from("orders").update({ status: "delivered" }).eq("id", "<any id>");
await supabase.from("profiles").update({ role: "admin" }).eq("id", "<your id>");
```

Both must fail.

## Adding a new table

1. `alter table ... enable row level security;`
2. Add `select` policies for the exact audience.
3. `revoke insert, update, delete ... from anon, authenticated;` if writes should go through functions.
4. Add functions for the allowed writes.

## Related docs

- [rpc_functions.md](./rpc_functions.md)
- [../operations/security_overview.md](../operations/security_overview.md)
