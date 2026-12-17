# Build 1.1 — Private image object read policy

The `product-images` bucket is private and has no client INSERT policy. The server-only upload route is the sole write path after authenticated vendor and product-ownership checks.

Storage SELECT permits:
- anonymous/authenticated readers to access an object only when its path is referenced by an active product in an active store; or
- the authenticated vendor who owns an active store to access an object whose path contains both their user ID and their own product ID.

The vendor-owner branch checks both path segments, not just the product ID. Verification documents remain in the separate private bucket.
