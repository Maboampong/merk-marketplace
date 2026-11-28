begin;
create table if not exists public.listing_decisions (listing_id uuid primary key references public.listings(id) on delete cascade, seller_id uuid not null, reason text not null check(char_length(reason) between 1 and 500), decided_at timestamptz not null default now());
alter table public.listing_decisions enable row level security;
revoke all on public.listing_decisions from public, anon, authenticated;
grant select,insert on public.listing_decisions to authenticated;
drop policy if exists decision_read on public.listing_decisions;
create policy decision_read on public.listing_decisions for select to authenticated using (seller_id=auth.uid() or public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator'));
drop policy if exists decision_insert on public.listing_decisions;
create policy decision_insert on public.listing_decisions for insert to authenticated with check ((public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator')) and exists(select 1 from public.listings l where l.id=listing_id and l.seller_id=listing_decisions.seller_id and l.status='rejected'));
create or replace function public.review_merk_listing(p_id uuid,p_approve boolean,p_reason text default '') returns void language plpgsql security invoker set search_path='' as $$
declare v_seller uuid;
begin
 if not (coalesce(public.has_role(auth.uid(),'owner'),false) or coalesce(public.has_role(auth.uid(),'admin'),false) or coalesce(public.has_role(auth.uid(),'moderator'),false)) then raise exception 'Staff access required'; end if;
 if p_approve is null then raise exception 'Choose a decision'; end if;
 if not p_approve and (p_reason is null or char_length(trim(p_reason)) not between 1 and 500) then raise exception 'Enter a rejection reason (1–500 characters)'; end if;
 update public.listings set status=case when p_approve then 'active'::public.listing_status else 'rejected'::public.listing_status end where id=p_id and status='pending_review' returning seller_id into v_seller;
 if not found then raise exception 'Listing is no longer pending review'; end if;
 if not p_approve then insert into public.listing_decisions(listing_id,seller_id,reason) values(p_id,v_seller,trim(p_reason)); end if;
end; $$;
revoke all on function public.review_merk_listing(uuid,boolean,text) from public,anon;
grant execute on function public.review_merk_listing(uuid,boolean,text) to authenticated;
notify pgrst, 'reload schema';
commit;
