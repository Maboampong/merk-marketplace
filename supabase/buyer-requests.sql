begin;
create table if not exists public.merk_buyer_requests (
 id uuid primary key default gen_random_uuid(), buyer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 keywords text not null check (keywords ~ '^[[:alnum:] ]{2,80}$' and length(trim(keywords)) >= 2),
 budget numeric(12,2) not null check (budget > 0), region text not null check (region in ('All Ghana','Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra','North East','Northern','Oti','Savannah','Upper East','Upper West','Volta','Western','Western North')),
 condition text not null check (condition in ('any','brand_new','like_new','used','refurbished')),
 created_at timestamptz not null default now()
);
alter table public.merk_buyer_requests enable row level security;
revoke all on public.merk_buyer_requests from anon, authenticated;
grant select, delete on public.merk_buyer_requests to authenticated;
grant insert (keywords,budget,region,condition) on public.merk_buyer_requests to authenticated;
drop policy if exists merk_request_read on public.merk_buyer_requests;
create policy merk_request_read on public.merk_buyer_requests for select to authenticated using (buyer_id = (select auth.uid()));
drop policy if exists merk_request_insert on public.merk_buyer_requests;
create policy merk_request_insert on public.merk_buyer_requests for insert to authenticated with check (buyer_id = (select auth.uid()));
drop policy if exists merk_request_delete on public.merk_buyer_requests;
create policy merk_request_delete on public.merk_buyer_requests for delete to authenticated using (buyer_id = (select auth.uid()));
create index if not exists merk_requests_owner on public.merk_buyer_requests(buyer_id,created_at desc);
commit;
