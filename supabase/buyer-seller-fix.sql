-- Run once in SQL Editor, after reviewing. Does not delete existing data.
begin;
alter policy "buyer starts conversation" on public.conversations with check (
 buyer_id = (select auth.uid()) and buyer_id <> seller_id and exists (
 select 1 from public.listings l where l.id = conversations.listing_id and l.status = 'active' and l.seller_id = conversations.seller_id));
revoke execute on function public.guard_listing_privileges() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
alter function public.touch_updated_at() set search_path = '';
commit;
