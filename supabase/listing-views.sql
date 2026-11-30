begin;
create schema if not exists merk_view_private;
revoke all on schema merk_view_private from public;
create table if not exists public.merk_listing_view_totals (
 listing_id uuid primary key references public.listings(id) on delete cascade,
 seller_id uuid not null,
 view_count bigint not null default 0 check(view_count >= 0)
);
alter table public.merk_listing_view_totals enable row level security;
revoke all on public.merk_listing_view_totals from public, anon, authenticated;
grant select on public.merk_listing_view_totals to authenticated;
drop policy if exists merk_views_owner_read on public.merk_listing_view_totals;
create policy merk_views_owner_read on public.merk_listing_view_totals for select to authenticated using (seller_id = (select auth.uid()));
create table if not exists merk_view_private.events (
 listing_id uuid not null references public.listings(id) on delete cascade,
 visitor_key text not null,
 last_seen timestamptz not null,
 primary key(listing_id,visitor_key)
);
alter table merk_view_private.events enable row level security;
revoke all on merk_view_private.events from public, anon, authenticated;
create or replace function merk_view_private.record_view(p_listing uuid,p_visitor uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_seller uuid; v_user uuid := auth.uid(); v_key text; v_added integer;
begin
 select seller_id into v_seller from public.listings where id=p_listing and status='active' for share;
 if not found or v_seller is null or v_user=v_seller then return; end if;
 if v_user is null and p_visitor is null then return; end if;
 v_key := case when v_user is not null then 'u:'||v_user::text else 'b:'||p_visitor::text end;
 insert into merk_view_private.events as e(listing_id,visitor_key,last_seen) values(p_listing,v_key,now())
 on conflict(listing_id,visitor_key) do update set last_seen=excluded.last_seen where e.last_seen <= now()-interval '24 hours';
 get diagnostics v_added = row_count;
 if v_added=1 then
 insert into public.merk_listing_view_totals as t(listing_id,seller_id,view_count) values(p_listing,v_seller,1)
 on conflict(listing_id) do update set view_count=t.view_count+1,seller_id=excluded.seller_id;
 end if;
end; $$;
revoke all on function merk_view_private.record_view(uuid,uuid) from public,anon,authenticated;
grant usage on schema merk_view_private to anon,authenticated;
grant execute on function merk_view_private.record_view(uuid,uuid) to anon,authenticated;
create or replace function public.record_merk_listing_view(p_listing uuid,p_visitor uuid) returns void
language sql security invoker set search_path = '' as $$ select merk_view_private.record_view(p_listing,p_visitor); $$;
revoke all on function public.record_merk_listing_view(uuid,uuid) from public,anon,authenticated;
grant execute on function public.record_merk_listing_view(uuid,uuid) to anon,authenticated;
do $$ begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime' and not puballtables) and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='merk_listing_view_totals') then
 alter publication supabase_realtime add table public.merk_listing_view_totals;
 end if;
end $$;
commit;
