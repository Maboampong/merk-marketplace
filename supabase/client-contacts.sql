begin;
create table if not exists public.merk_contact_views (
 listing_id uuid not null references public.listings(id) on delete cascade,
 buyer_id uuid not null references public.profiles(id) on delete cascade,
 seller_id uuid not null references public.profiles(id) on delete cascade,
 allow_message boolean not null default false,
 viewed_at timestamptz not null default now(),
 primary key(listing_id,buyer_id), check(buyer_id<>seller_id)
);
alter table public.merk_contact_views enable row level security;
revoke all on public.merk_contact_views from public,anon,authenticated;
grant select,insert on public.merk_contact_views to authenticated;
drop policy if exists merk_contact_insert on public.merk_contact_views;
create policy merk_contact_insert on public.merk_contact_views for insert to authenticated with check (buyer_id=auth.uid() and exists(select 1 from public.listings l join public.seller_contacts c on c.seller_id=l.seller_id where l.id=merk_contact_views.listing_id and l.seller_id=merk_contact_views.seller_id and l.status='active' and c.visible and length(trim(c.phone))>0));
-- Buyers can see their own records; sellers only see opted-in identities.
drop policy if exists merk_contact_read on public.merk_contact_views;
create policy merk_contact_read on public.merk_contact_views for select to authenticated using (buyer_id=auth.uid() or (seller_id=auth.uid() and allow_message));
drop policy if exists merk_seller_starts_conversation on public.conversations;
create policy merk_seller_starts_conversation on public.conversations for insert to authenticated with check (seller_id=auth.uid() and exists(select 1 from public.merk_contact_views v join public.listings l on l.id=v.listing_id where v.listing_id=conversations.listing_id and v.buyer_id=conversations.buyer_id and v.seller_id=conversations.seller_id and v.allow_message and l.status='active' and l.seller_id=auth.uid()));
-- Aggregate only, without exposing non-consenting buyer identities.
create or replace function public.merk_contact_totals() returns table(listing_id uuid, total bigint) language sql stable security definer set search_path='' as $$ select v.listing_id,count(*) from public.merk_contact_views v where v.seller_id=auth.uid() group by v.listing_id $$;
revoke all on function public.merk_contact_totals() from public,anon;
grant execute on function public.merk_contact_totals() to authenticated;
commit;
