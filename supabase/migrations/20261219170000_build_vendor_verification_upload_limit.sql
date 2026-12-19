-- Keep the private vendor verification bucket aligned with the 5 MiB
-- application limit. Browser uploads bypass the Next.js request body limit,
-- while Storage remains the authoritative size and MIME enforcement layer.
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array[
      'application/pdf',
      'image/jpeg',
      'image/png'
    ]::text[]
where id = 'vendor-documents';

do $$
begin
  if not exists (
    select 1
    from storage.buckets
    where id = 'vendor-documents'
      and public = false
      and file_size_limit = 5242880
      and allowed_mime_types = array[
        'application/pdf',
        'image/jpeg',
        'image/png'
      ]::text[]
  ) then
    raise exception 'vendor-documents bucket configuration was not updated as expected';
  end if;
end;
$$;
