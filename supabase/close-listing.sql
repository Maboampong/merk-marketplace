-- Run after listing-edit.sql. Enum addition must commit before use.
alter type public.listing_status add value if not exists 'closed';
commit;
begin;
create or replace function public.guard_listing_privileges() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and not (coalesce(public.has_role(auth.uid(),'owner'),false) or coalesce(public.has_role(auth.uid(),'admin'),false) or coalesce(public.has_role(auth.uid(),'moderator'),false)) then
  if new.seller_id is distinct from old.seller_id or new.is_featured is distinct from old.is_featured then raise exception 'Staff access required'; end if;
  if old.seller_id=auth.uid() and new.status='closed' and old.status in ('draft','active','rejected','pending_review') then
   if (to_jsonb(new)-'status'-'updated_at') is distinct from (to_jsonb(old)-'status'-'updated_at') then raise exception 'Closure cannot change listing details'; end if;
   return new;
  end if;
  if new.status is distinct from old.status and not (old.seller_id=auth.uid() and old.status in ('draft','active','rejected','pending_review','closed') and new.status='pending_review') then raise exception 'Only marketplace staff can approve listings'; end if;
  if old.status='active' and new.status<>'pending_review' then raise exception 'Published listings require staff review before editing'; end if;
 end if;
 return new;
end; $$;
revoke execute on function public.guard_listing_privileges() from public,anon,authenticated;
create or replace function public.close_merk_listing(p_id uuid) returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 update public.listings set status='closed' where id=p_id and seller_id=auth.uid() and status in ('draft','active','rejected','pending_review');
 if not found then raise exception 'Listing cannot be closed'; end if;
end; $$;
create or replace function public.reopen_merk_listing(p_id uuid) returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 update public.listings set status='pending_review' where id=p_id and seller_id=auth.uid() and status='closed';
 if not found then raise exception 'Listing cannot be reopened'; end if;
end; $$;
revoke all on function public.close_merk_listing(uuid), public.reopen_merk_listing(uuid) from public,anon;
grant execute on function public.close_merk_listing(uuid), public.reopen_merk_listing(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
