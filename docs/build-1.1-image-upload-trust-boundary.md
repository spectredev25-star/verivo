# Build 1.1 — Image upload trust boundary

The browser has no direct write permission to the `product-images` bucket or `product_images` table.

The authenticated route first verifies the Supabase session, authoritative vendor role, active store, and product ownership. It then consumes the vendor's database-backed upload allowance before reading the request body. It validates the file size, declared MIME, and file signature, and generates the object path itself.

Only after those checks does the route instantiate `createAdminClient()` from the server-only `libs/supabase/admin.ts` module. The service-role client writes the image object and metadata, and removes the object if metadata insertion fails. The browser never receives the service-role credential.

Deployment prerequisite: configure `SUPABASE_SERVICE_ROLE_KEY` as a server-side environment secret in Vercel for the relevant environments. Do not use a `NEXT_PUBLIC_` variable, commit the secret, or paste it into chat.

The migration removes the vendor Storage INSERT policy and revokes client INSERT privileges on `public.product_images`. Public/owner reads remain governed by Storage SELECT RLS and short-lived signed URLs.
