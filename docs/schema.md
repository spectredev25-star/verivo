# Database schema evidence

There is no `supabase/` directory or migration SQL in this repository. Every
table and database object listed below is therefore **inferred from app
queries only**, not confirmed by migrations. Column names are limited to
columns selected or written by the app; this is not a complete schema.

## Tables

| Table | Evidence visible in application code | Classification |
| --- | --- | --- |
| `user_roles` | Reads `user_id`, `role` for customer/vendor/admin authorization. | Inferred from app queries only |
| `stores` | Reads `id`, `owner_id`, `name`, `slug`, `status`; onboarding also writes `owner_id`, `name`, `slug`, `description`, `phone`, `address`, `status`. | Inferred from app queries only |
| `vendor_verifications` | Reads `id`, `store_id`, `submitted_by`, `status`, `business_name`, `document_path`, `created_at`, `review_notes`; submission writes `store_id`, `submitted_by`, `status`, `business_name`, `document_path`. | Inferred from app queries only |
| `profiles` | Admin vendor listing reads `id`, `full_name`, and `phone`. | Inferred from app queries only |
| `products` | Product APIs read/write `id`, `store_id`, `category_id`, `name`, `slug`, `description`, `price`, `currency`, `stock_quantity`, and `status`; storefront and vendor pages also read `created_at`. | Inferred from app queries only |
| `categories` | Reads `id`, `name`, `slug`, and filters by `is_active`. | Inferred from app queries only |
| `product_images` | Storefront and vendor pages query `id`, `image_url`, `alt_text`, and `display_order`. | Inferred from app queries only |

## RPC functions

| Function | Application usage | Classification |
| --- | --- | --- |
| `review_vendor_verification` | Called by the admin review action with `p_verification_id`, `p_decision`, and `p_review_notes`; app decisions are `approved` or `rejected`. | Inferred from app queries only |

The function definition, authorization checks, RLS interaction, and any
side-effects (including store status updates) are unavailable in this repo.

## Storage

| Bucket | Application usage | Classification |
| --- | --- | --- |
| `vendor-documents` | Vendor uploads verification documents; admin document route requests a signed URL. | Inferred from app queries only |

No bucket configuration, access rules, or public/private setting is present
in repository migrations.

## RLS policies and triggers

No RLS policies or trigger definitions were found because no migration files
are present. The application uses Supabase queries and RPC calls, but their
database authorization behavior cannot be confirmed here.

## Confirmation summary

- **Confirmed in migrations:** none. There are no migrations in the repo.
- **Inferred from app queries only:** all seven tables, the RPC, and the
  storage bucket listed above.
