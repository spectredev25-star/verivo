-- Correct the applicant Storage upload path check.
-- Qualify the object key: an unqualified "name" is ambiguous once the
-- policy subquery joins public.stores, which also has a name column.

DROP POLICY IF EXISTS "Applicants upload own pending store documents"
  ON storage.objects;

CREATE POLICY "Applicants upload own pending store documents"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'vendor-documents'
  AND (storage.foldername(storage.objects.name))[1] = (SELECT auth.uid())::text
  AND EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.stores s ON s.owner_id = ur.user_id
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.role = 'customer'::public.app_role
      AND s.status = 'pending'
      AND s.id::text = (storage.foldername(storage.objects.name))[2]
  )
);
