begin;
create schema if not exists merk_private;
revoke all on schema merk_private from public,anon,authenticated;
create table if not exists public.merk_safety_alerts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null,
 display_name text not null, kind text not null, reason text not null,
 listing_id uuid, event_key text not null unique, created_at timestamptz not null default now(), reviewed_at timestamptz
);
alter table public.merk_safety_alerts enable row level security;
revoke all on public.merk_safety_alerts from public,anon,authenticated;
grant select,update(reviewed_at) on public.merk_safety_alerts to authenticated;
drop policy if exists alerts_read on public.merk_safety_alerts;
create policy alerts_read on public.merk_safety_alerts for select to authenticated using(public.merk_safety_staff());
drop policy if exists alerts_review on public.merk_safety_alerts;
create policy alerts_review on public.merk_safety_alerts for update to authenticated using(public.merk_safety_staff()) with check(public.merk_safety_staff());
create index if not exists merk_alerts_created on public.merk_safety_alerts(created_at desc);
create or replace function merk_private.add_alert(u uuid,k text,r text,l uuid,ek text) returns void language sql security definer set search_path='' as $$
 insert into public.merk_safety_alerts(user_id,display_name,kind,reason,listing_id,event_key)
 values(u,coalesce((select nullif(display_name::text,'') from public.profiles where id=u),'Unnamed user'),k,left(r,1000),l,ek) on conflict(event_key) do nothing;
$$;
create or replace function merk_private.report_alert() returns trigger language plpgsql security definer set search_path='' as $$
declare seller uuid;
begin
 if auth.uid() is null or new.reporter_id is distinct from auth.uid() then raise exception 'Invalid reporter'; end if;
 select seller_id into seller from public.listings where id=new.listing_id;
 if seller is null or seller=auth.uid() or new.reported_user_id is distinct from seller then raise exception 'Invalid reported seller'; end if;
 perform merk_private.add_alert(seller,'User report',coalesce(new.reason,'Listing requires review'),new.listing_id,'report:'||new.listing_id::text||':'||auth.uid()::text);
 return new;
end $$;
drop trigger if exists merk_report_alert on public.reports;
create trigger merk_report_alert after insert on public.reports for each row execute function merk_private.report_alert();
create or replace function merk_private.listing_alert() returns trigger language plpgsql security definer set search_path='' as $$
declare txt text; k text;
begin
 if new.status::text <> 'pending_review' then return new; end if;
 if tg_op='UPDATE' then if old.status::text='pending_review' and old.title is not distinct from new.title and old.description is not distinct from new.description then return new; end if; end if;
 txt:=lower(coalesce(new.title,'')||' '||coalesce(new.description,''));
 if txt ~ '(fake passport|stolen credit card|counterfeit currency|sell cocaine|sell heroin|stolen account)' then
 perform merk_private.add_alert(new.seller_id,'Suspected prohibited listing','Listing text matched a prohibited-item phrase; manual review required.',new.id,'listing:'||new.id::text||':'||md5(txt));
 end if;
 return new;
end $$;
drop trigger if exists merk_listing_alert on public.listings;
create trigger merk_listing_alert after insert or update on public.listings for each row execute function merk_private.listing_alert();
revoke all on all functions in schema merk_private from public,anon,authenticated;
do $$ begin if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='merk_safety_alerts') then alter publication supabase_realtime add table public.merk_safety_alerts; end if; end $$;
notify pgrst,'reload schema';
commit;
