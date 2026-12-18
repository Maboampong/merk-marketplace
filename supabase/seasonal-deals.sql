begin;
create table if not exists public.merk_deals(listing_id uuid primary key references public.listings(id) on delete cascade, offer_price numeric(12,2) not null check(offer_price>0), expires_at timestamptz not null);
alter table public.merk_deals enable row level security;
revoke all on public.merk_deals from public,anon,authenticated;
create or replace function public.merk_set_deal(p_listing uuid,p_price numeric) returns void language plpgsql security definer set search_path='' as $$
declare d date := (now() at time zone 'UTC')::date; base numeric;
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 if not (extract(dow from d)=5 or (extract(month from d)=12 and (extract(day from d)<=26 or extract(day from d)>=28)) or (extract(month from d)=1 and extract(day from d)<=7)) then raise exception 'No active campaign'; end if;
 select price into base from public.listings where id=p_listing and seller_id=auth.uid() and status='active';
 if base is null or p_price is null or p_price<=0 or p_price>=base then raise exception 'Choose a positive offer below your active listing price'; end if;
 insert into public.merk_deals values(p_listing,p_price,((d+1)::timestamp at time zone 'UTC')) on conflict(listing_id) do update set offer_price=excluded.offer_price,expires_at=excluded.expires_at;
end $$;
create or replace function public.merk_live_deals() returns table(id uuid,title text,region text,original_price numeric,offer_price numeric) language sql stable security definer set search_path='' as $$
 select l.id,l.title::text,l.region::text,l.price::numeric,d.offer_price from public.merk_deals d join public.listings l on l.id=d.listing_id where d.expires_at>now() and l.status='active' and d.offer_price<l.price order by d.expires_at,l.id limit 100
$$;
create or replace function public.merk_my_deal_matches() returns table(id uuid) language sql stable security definer set search_path='' as $$
 select distinct l.id from public.merk_deals d join public.listings l on l.id=d.listing_id join public.merk_buyer_requests r on r.buyer_id=auth.uid() and d.offer_price<=r.budget and (r.region='All Ghana' or r.region=l.region::text) and (r.condition='any' or r.condition=l.condition::text) where d.expires_at>now() and l.status='active' and d.offer_price<l.price and not exists(select 1 from regexp_split_to_table(trim(r.keywords),' +') as w(word) where l.title not ilike '%'||w.word||'%') limit 100
$$;
revoke all on function public.merk_set_deal(uuid,numeric),public.merk_live_deals(),public.merk_my_deal_matches() from public,anon,authenticated;
grant execute on function public.merk_set_deal(uuid,numeric),public.merk_my_deal_matches() to authenticated;
grant execute on function public.merk_live_deals() to anon,authenticated;
commit;
