# Storage

> Two public buckets hold shop and product images.

| Bucket | Used for | Resize in browser |
|---|---|---|
| `shop-images` | Shop photo | 1280 px longest side, WebP |
| `product-images` | Product photo | 1024 px longest side, WebP |

## Bucket limits

| Rule | Value |
|---|---|
| File size | 2 MB |
| Allowed types | JPEG, PNG, WebP |
| Read | Public |

The UI accepts files up to 15 MB and compresses them with `lib/utils/image.ts` before upload, so phone photos do not hit the 2 MB limit.

## Path convention

```
<user-id>/<timestamp>.webp
```

Policies allow a user to write only inside the folder with their own user id.

## Upload flow

1. The user picks a file. The form checks type and size.
2. `compressImage()` draws it on a canvas and exports WebP (falls back to JPEG).
3. The file is uploaded with `cacheControl: 31536000`.
4. `getPublicUrl()` returns the URL, which is saved in `shops.image_url` or `products.image_url`.

## Showing images

`next.config.ts` allows `*.supabase.co/storage/v1/object/public/**` for `next/image`. Local blob previews use a plain `<img>` tag.

## Known gap

When an image is replaced or a product is deleted, the old file stays in storage. This is harmless for an MVP. A cleanup job is on the [roadmap](../operations/roadmap.md).

## Related docs

- [../features/shop_setup.md](../features/shop_setup.md)
- [../features/products_and_stock.md](../features/products_and_stock.md)
