# Database Schema

> Postgres with PostGIS. Types are generated into `types/database.ts`.

## Relationships

```mermaid
erDiagram
  PROFILES ||--o| SHOPS : owns
  PROFILES ||--o{ ORDERS : places
  PROFILES ||--o{ ADDRESSES : saves
  SHOPS ||--o{ PRODUCTS : sells
  SHOPS ||--o{ SHOP_HOURS : has
  SHOPS ||--o{ ORDERS : receives
  ORDERS ||--|{ ORDER_ITEMS : contains
  PRODUCTS ||--o{ ORDER_ITEMS : "snapshotted in"
  SHOPS ||--o{ CONVERSATIONS : has
  PROFILES ||--o{ CONVERSATIONS : starts
  CONVERSATIONS ||--o{ MESSAGES : contains
```

## Enums

| Enum | Values |
|---|---|
| `user_role` | `customer`, `shopkeeper`, `admin` |
| `order_status` | `pending`, `accepted`, `rejected`, `out_for_delivery`, `delivered`, `cancelled` |

## Tables

### `profiles`
One row per user. Created by the `handle_new_user` trigger.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | Same as `auth.users.id` |
| `role` | `user_role` | Default `customer` |
| `full_name` | text | 1 to 80 characters |
| `phone` | text | Bangladeshi mobile format `01[3-9]XXXXXXXX` |
| `created_at` | timestamptz | |

### `shops`
One shop per owner (unique index on `owner_id`).

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | |
| `owner_id` | uuid | References `profiles` |
| `name`, `description`, `address`, `image_url` | text | |
| `location` | geography(Point, 4326) | Shop position. GIST index |
| `delivery_radius_m` | int | 100 to 20000 (UI allows 200 to 10000) |
| `is_open` | boolean | Master switch: accepting orders |
| `hours_enabled` | boolean | Use the weekly schedule |
| `is_approved` | boolean | Set only by an admin |
| `review_note` | text | Reason for rejection or suspension |
| `reviewed_at` | timestamptz | |

### `shop_hours`
Up to one row per weekday per shop.

| Column | Notes |
|---|---|
| `shop_id`, `weekday` | Primary key. `weekday` 0 = Sunday ... 6 = Saturday |
| `open_time`, `close_time` | `time`. `close <= open` means after midnight |

### `products`

| Column | Type | Notes |
|---|---|---|
| `id`, `shop_id` | uuid | |
| `name` | text | 1 to 120 characters |
| `price` | numeric(10,2) | 0 to 1,000,000 |
| `unit` | text | `kg`, `g`, `l`, `ml`, `piece`, `dozen`, `pack` |
| `category` | text | One of 13 keys, or null |
| `in_stock` | boolean | |
| `stock_qty` | int | Optional, 0 to 100000. Null = not tracked |
| `description`, `image_url` | text | |

### `addresses`
Saved delivery addresses.

| Column | Notes |
|---|---|
| `user_id`, `label`, `details` | `label` is `home`, `office`, `other` or custom text |
| `location` | geography point |
| `is_default` | One default per user |

### `orders`

| Column | Notes |
|---|---|
| `customer_id`, `shop_id`, `status` | |
| `total` | Calculated on the server |
| `delivery_address`, `delivery_location`, `phone`, `note` | Copied at order time |
| `customer_name` | Copied from the profile by a trigger |
| `payment_method` | Currently always `cod` |

### `order_items`
A snapshot of what was bought: `product_name`, `qty`, `price_at_order`. `product_id` becomes null if the product is deleted later.

### `conversations`
One per (shop, customer) pair.

| Column | Notes |
|---|---|
| `last_message_at`, `last_message_preview` | For the inbox |
| `customer_unread`, `shop_unread` | Unread counters |
| `customer_cleared_at`, `shop_cleared_at` | "Delete for me" timestamps |

### `messages`
`conversation_id`, `sender_id`, `body` (1 to 1000 characters), `created_at`.

### Support tables

| Table | Purpose |
|---|---|
| `blocked_email_domains` | Disposable email domains (no client access) |
| `chat_usage` | Counts AI assistant requests per user (no client access) |
| `role_changes` | Optional audit log if the admin manager is installed |
| `spatial_ref_sys` | PostGIS internal table |

## Triggers

| Trigger | Effect |
|---|---|
| `on_auth_user_created` | Creates the profile |
| `orders_set_customer_name` | Copies the customer's name into the order |
| `products_sync_stock` | Stock 0 turns `in_stock` off. Restocking turns it back on |
| `orders_restore_stock` | Rejected or cancelled orders return their quantity |
| `messages_after_insert` | Updates preview, time and unread counters |
| `shops_resubmit_trigger` | Saving a rejected shop clears the rejection and sends it for review again |

## Related docs

- [migrations.md](./migrations.md)
- [rpc_functions.md](./rpc_functions.md)
- [row_level_security.md](./row_level_security.md)
