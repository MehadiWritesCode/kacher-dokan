# RPC Functions

> Postgres functions the app calls with `supabase.rpc(name, args)`. Sensitive writes only happen here.

`Definer` means the function runs with owner rights (`security definer`) and checks the caller itself. `Invoker` means RLS applies.

## Shops and discovery

| Function | Who | Type | Purpose |
|---|---|---|---|
| `nearby_shops(user_lat, user_lng)` | Anyone | Invoker | Approved shops whose radius covers the point, nearest first, with effective open state |
| `get_shop(p_id)` | Anyone | Invoker | One shop with hours, effective open state and `is_owner` |
| `get_my_shop()` | Shopkeeper | Invoker | Own shop with review note, hours and `is_open_now` |
| `save_my_shop(...)` | Shopkeeper | Definer | Create or update the shop and its weekly hours |
| `shop_is_open(p_shop_id)` | Anyone | Invoker | Master switch AND schedule (Asia/Dhaka time) |
| `search_products(query, lat, lng)` | Logged in | Invoker | Product search across approved shops with delivery flag |

## Orders

| Function | Who | Purpose |
|---|---|---|
| `place_order(...)` | Customer | Validate everything, lock products, reduce stock, create the order |
| `cancel_my_order(p_id)` | Customer | Cancel own `pending` order |
| `set_order_status(p_id, p_status)` | Shop owner | Move an order along valid steps |

`set_order_status` allowed steps:

| From | To |
|---|---|
| `pending` | `accepted`, `rejected` |
| `accepted` | `out_for_delivery`, `cancelled` |
| `out_for_delivery` | `delivered` |

## Addresses

| Function | Purpose |
|---|---|
| `list_my_addresses()` | Own addresses with `lat` and `lng` |
| `save_my_address(label, details, lat, lng, default)` | Create or update (max 5, no duplicates by text) |
| `delete_my_address(id)` | Delete. The newest remaining address becomes default if needed |
| `set_default_address(id)` | Choose the default |

## Messaging

| Function | Purpose |
|---|---|
| `start_conversation(shop_id)` | Get or create the chat with a shop |
| `send_message(conversation_id, body)` | Send (1 to 1000 characters, max 20 per minute) |
| `mark_conversation_read(conversation_id)` | Reset own unread counter |
| `get_conversation(id)` | Header data and which side the caller is |
| `list_conversations()` | Inbox rows visible to the caller |
| `my_unread_count()` | Total unread for the navbar badge |
| `clear_conversation(id)` | "Delete for me"; hard-deletes when both sides cleared |

## Admin and roles

| Function | Purpose |
|---|---|
| `is_admin()` | Used inside policies and functions |
| `admin_list_shops()` | All shops with owner contact data. Empty for non-admins |
| `set_shop_review(id, approved, note)` | Approve, or reject/suspend with a required note |
| `become_shopkeeper()` | Upgrades a `customer` to `shopkeeper` (used by Google sign-up) |

## Security and AI support

| Function | Purpose |
|---|---|
| `hook_block_disposable_email(event)` | Auth Hook that blocks disposable domains |
| `consume_chat_quota()` | Returns false after 20 requests in 10 minutes or 100 per day |

## Calling from TypeScript

```ts
const { data, error } = await supabase.rpc("nearby_shops", {
  user_lat: 23.81,
  user_lng: 90.41,
});
```

Errors from rules are plain messages such as `shop is closed` or `insufficient stock`. The UI maps them to translated text.

## Related docs

- [row_level_security.md](./row_level_security.md)
- [../features/checkout_and_saved_addresses.md](../features/checkout_and_saved_addresses.md)
