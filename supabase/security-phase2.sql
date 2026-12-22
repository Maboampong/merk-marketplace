begin;
-- Additional restrictions only; existing permissive ownership policies remain necessary.
alter table public.listings enable row level security;
drop policy if exists merk_secure_listing_insert on public.listings;
create policy merk_secure_listing_insert on public.listings as restrictive for insert to authenticated
with check (seller_id = (select auth.uid()) and status in ('draft','pending_review') and is_featured is not true);
drop policy if exists merk_secure_guest_insert on public.listings;
create policy merk_secure_guest_insert on public.listings as restrictive for insert to anon with check (false);
-- Keep the existing campaign schedule and price rules; enforce account safety inside the privileged RPC.
create or replace function public.merk_set_deal(p_listing uuid,p_price numeric) returns void language plpgsql security definer set search_path='' as $$
declare d date := (now() at time zone 'UTC')::date; base numeric;
begin
 if auth.uid() is null or public.merk_account_blocked(auth.uid()) then raise exception 'Account not authorized'; end if;
 if not (extract(dow from d)=5 or (extract(month from d)=12 and (extract(day from d)<=26 or extract(day from d)>=28)) or (extract(month from d)=1 and extract(day from d)<=7)) then raise exception 'No active campaign'; end if;
 select price into base from public.listings where id=p_listing and seller_id=auth.uid() and status='active' for update;
 if base is null or p_price is null or p_price::text in ('NaN','Infinity','-Infinity') or p_price<=0 or p_price>=base then raise exception 'Choose a positive offer below your active listing price'; end if;
 insert into public.merk_deals values(p_listing,p_price,((d+1)::timestamp at time zone 'UTC')) on conflict(listing_id) do update set offer_price=excluded.offer_price,expires_at=excluded.expires_at;
end $$;
revoke all on function public.merk_set_deal(uuid,numeric) from public,anon;
grant execute on function public.merk_set_deal(uuid,numeric) to authenticated;
create or replace function public.merk_live_deals() returns table(id uuid,title text,region text,original_price numeric,offer_price numeric) language sql stable security definer set search_path='' as $$
 select l.id,l.title::text,l.region::text,l.price::numeric,d.offer_price from public.merk_deals d join public.listings l on l.id=d.listing_id where d.expires_at>now() and l.status='active' and d.offer_price<l.price and not public.merk_account_blocked(l.seller_id) order by d.expires_at,l.id limit 100
$$;
create or replace function public.merk_my_deal_matches() returns table(id uuid) language sql stable security definer set search_path='' as $$
 select distinct l.id from public.merk_deals d join public.listings l on l.id=d.listing_id join public.merk_buyer_requests r on r.buyer_id=auth.uid() and d.offer_price<=r.budget and (r.region='All Ghana' or r.region=l.region::text) and (r.condition='any' or r.condition=l.condition::text) where d.expires_at>now() and l.status='active' and d.offer_price<l.price and not public.merk_account_blocked(l.seller_id) and not exists(select 1 from regexp_split_to_table(trim(r.keywords),' +') as w(word) where l.title not ilike '%'||w.word||'%') limit 100
$$;
revoke all on function public.merk_live_deals(),public.merk_my_deal_matches() from public,anon,authenticated;
grant execute on function public.merk_live_deals() to anon,authenticated;
grant execute on function public.merk_my_deal_matches() to authenticated;
notify pgrst,'reload schema';
commit;
