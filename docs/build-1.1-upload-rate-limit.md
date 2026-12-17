# Build 1.1 — Product image upload throttling

The upload endpoint allows up to 20 upload attempts per authenticated vendor during a rolling ten-minute window.

The counter is stored in `private.product_image_upload_rate_limits`. A SECURITY DEFINER function performs an atomic upsert keyed by the authenticated user ID and verifies that the caller's authoritative role is `vendor`. The table and private schema are not exposed to anon/authenticated API roles. The function is executable only by authenticated users.

The endpoint consumes an upload attempt after authentication, active-store ownership, product ownership, and request-size checks, but before parsing multipart form data. This prevents repeated unauthenticated or non-vendor requests from consuming image-processing resources and throttles repeated valid-vendor attempts before body parsing. Invalid files still consume an attempt, by design.

The limit is shared across serverless function instances and returns HTTP 429 when reached. The pgTAP suite verifies that customer roles cannot consume the allowance, 20 attempts are accepted, and the 21st is rejected.
