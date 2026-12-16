-- BUILD 0.2 follow-up: close the remaining default-ACL and admin-review gaps.
-- This migration is additive and preserves existing application data.

-- Future application objects created by the verified migration owner must not
-- inherit API-role access. Explicit GRANT statements are required per object.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;

-- PUBLIC's default function EXECUTE grant is global; a schema-scoped
-- REVOKE cannot remove it. Revoke it globally for future postgres-owned
-- functions, then remove API-role grants in the public schema.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;

-- The admin vendor-review screen directly reads applicant profiles and store
-- details. Keep those reads unavailable to ordinary customers and vendors.
DROP POLICY IF EXISTS "Admins can view all applicant profiles"
  ON public.profiles;

CREATE POLICY "Admins can view all applicant profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.role = 'admin'::public.app_role
  )
);

DROP POLICY IF EXISTS "Admins can view all stores"
  ON public.stores;

CREATE POLICY "Admins can view all stores"
ON public.stores
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.role = 'admin'::public.app_role
  )
);

-- Require the Storage object path to identify the applicant's exact pending
-- store: <auth-user-id>/<store-id>/<filename>. This prevents uploads into
-- arbitrary store folders even when the user owns another pending store.
DROP POLICY IF EXISTS "Applicants upload own verification documents"
  ON storage.objects;

DROP POLICY IF EXISTS "Applicants upload own pending store documents"
  ON storage.objects;

CREATE POLICY "Applicants upload own pending store documents"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'vendor-documents'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.stores s ON s.owner_id = ur.user_id
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.role = 'customer'::public.app_role
      AND s.status = 'pending'
      AND s.id::text = (storage.foldername(name))[2]
  )
);
