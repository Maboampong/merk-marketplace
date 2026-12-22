begin;
create table if not exists public.merk_account_safety (user_id uuid primary key references auth.users(id) on delete cascade, status text not null check(status in ('active','warned','restricted','suspended','banned')), reason text not null, updated_at timestamptz not null default now());
create table if not exists public.merk_safety_audit (id bigint generated always as identity primary key, user_id uuid not null, actor uuid not null, status text not null, reason text not null, created_at timestamptz default now());
create table if not exists public.merk_safety_appeals (id bigint generated always as identity primary key, user_id uuid not null default auth.uid(), explanation text not null check(length(explanation) between 10 and 2000), created_at timestamptz default now());
create or replace function public.merk_safety_staff() returns boolean language sql stable security definer set search_path='' as $$ select coalesce(public.has_role(auth.uid(),'owner'),false) or coalesce(public.has_role(auth.uid(),'admin'),false) $$;
create or replace function public.merk_account_blocked(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.merk_account_safety where user_id=p_user and status in ('restricted','suspended','banned')) $$;
alter table public.merk_account_safety enable row level security;
alter table public.merk_safety_audit enable row level security;
alter table public.merk_safety_appeals enable row level security;
revoke all on public.merk_account_safety,public.merk_safety_audit,public.merk_safety_appeals from anon,authenticated;
grant select on public.merk_account_safety,public.merk_safety_audit,public.merk_safety_appeals to authenticated;
grant insert(explanation) on public.merk_safety_appeals to authenticated;
drop policy if exists safety_read on public.merk_account_safety;
create policy safety_read on public.merk_account_safety for select to authenticated using(user_id=auth.uid() or public.merk_safety_staff());
drop policy if exists safety_audit_read on public.merk_safety_audit;
create policy safety_audit_read on public.merk_safety_audit for select to authenticated using(public.merk_safety_staff());
drop policy if exists safety_appeal_read on public.merk_safety_appeals;
create policy safety_appeal_read on public.merk_safety_appeals for select to authenticated using(user_id=auth.uid() or public.merk_safety_staff());
drop policy if exists safety_appeal_insert on public.merk_safety_appeals;
create policy safety_appeal_insert on public.merk_safety_appeals for insert to authenticated with check(user_id=auth.uid() and public.merk_account_blocked(auth.uid()));
create or replace function public.merk_set_account_safety(p_user uuid,p_status text,p_reason text) returns void language plpgsql security definer set search_path='' as $$ begin
 if not public.merk_safety_staff() or p_user=auth.uid() or coalesce(public.has_role(p_user,'owner'),false) or coalesce(public.has_role(p_user,'admin'),false) then raise exception 'Action not authorized'; end if;
 if p_status not in ('active','warned','restricted','suspended','banned') or p_reason is null or length(trim(p_reason)) not between 5 and 1000 then raise exception 'Invalid decision'; end if;
 insert into public.merk_account_safety(user_id,status,reason) values(p_user,p_status,trim(p_reason)) on conflict(user_id) do update set status=excluded.status,reason=excluded.reason,updated_at=now();
 insert into public.merk_safety_audit(user_id,actor,status,reason) values(p_user,auth.uid(),p_status,trim(p_reason));
 end $$;
revoke all on function public.merk_set_account_safety(uuid,text,text) from public,anon;
grant execute on function public.merk_set_account_safety(uuid,text,text) to authenticated;
-- Restrictive policies combine with existing permissions, never grant additional access.
do $$ declare t text; begin foreach t in array array['listings','listing_images','messages','conversations','merk_buyer_requests','seller_contacts','favorites'] loop
 if to_regclass('public.'||t) is not null then
 execute format('drop policy if exists merk_safety_insert on public.%I',t);
 execute format('drop policy if exists merk_safety_update on public.%I',t);
 execute format('create policy merk_safety_insert on public.%I as restrictive for insert to authenticated with check (not public.merk_account_blocked(auth.uid()))',t);
 execute format('create policy merk_safety_update on public.%I as restrictive for update to authenticated using (not public.merk_account_blocked(auth.uid())) with check (not public.merk_account_blocked(auth.uid()))',t);
 end if; end loop; end $$;
drop policy if exists merk_safety_listing_visibility on public.listings;
create policy merk_safety_listing_visibility on public.listings as restrictive for select to anon,authenticated using(not public.merk_account_blocked(seller_id) or seller_id=auth.uid() or public.merk_safety_staff());
notify pgrst,'reload schema';
commit;
