-- Record both approval and rejection decisions, including rejected applications
-- where no user-role or store-status transition occurs.

create or replace function public.audit_vendor_verification_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status is distinct from new.status then
    insert into public.audit_events (
      actor_user_id,
      action,
      target_type,
      target_id,
      previous_state,
      new_state,
      reason,
      metadata
    )
    values (
      coalesce(new.reviewed_by, auth.uid()),
      'vendor_verification.' || new.status,
      'vendor_verification',
      new.id,
      jsonb_build_object('status', old.status),
      jsonb_build_object('status', new.status, 'reviewed_at', new.reviewed_at),
      new.review_notes,
      jsonb_build_object(
        'store_id', new.store_id,
        'submitted_by', new.submitted_by
      )
    );
  end if;

  return new;
end;
$$;

drop trigger if exists audit_vendor_verification_review
  on public.vendor_verifications;

create trigger audit_vendor_verification_review
after update of status on public.vendor_verifications
for each row
execute function public.audit_vendor_verification_review();

revoke all on function public.audit_vendor_verification_review()
  from public, anon, authenticated;
