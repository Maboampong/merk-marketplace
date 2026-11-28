begin;
-- Seller edits always withdraw the listing for review, including staff-owned listings via the edit RPC.
create or replace function public.guard_listing_privileges() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and not (public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator')) then
 if new.seller_id is distinct from old.seller_id or new.is_featured is distinct from old.is_featured or (new.status is distinct from old.status and not (old.seller_id=auth.uid() and old.status in ('draft','active','rejected','pending_review') and new.status='pending_review')) then raise exception 'Only marketplace staff can approve listings or change ownership'; end if;
 if old.status='active' and new.status<>'pending_review' then raise exception 'Published listings require staff review before editing'; end if;
 end if;
 return new;
end; $$;
revoke execute on function public.guard_listing_privileges() from public,anon,authenticated;
-- Prevent direct edits to published image rows, including concurrent approval.
create or replace function public.guard_merk_image_edit() returns trigger language plpgsql security invoker set search_path='' as $$
declare v_id uuid; v_status public.listing_status;
begin
 if tg_op='UPDATE' and new.listing_id<>old.listing_id then raise exception 'Cannot move listing images'; end if;
 if tg_op='DELETE' then v_id:=old.listing_id; else v_id:=new.listing_id; end if;
 select status into v_status from public.listings where id=v_id for update;
 if v_status='active' then raise exception 'Withdraw listing for review before changing images'; end if;
 if tg_op='DELETE' then return old; end if; return new;
end; $$;
drop trigger if exists merk_image_edit_guard on public.listing_images;
create trigger merk_image_edit_guard before insert or update or delete on public.listing_images for each row execute function public.guard_merk_image_edit();
create or replace function public.edit_merk_listing(p_id uuid,p_title text,p_description text,p_price numeric,p_paths text[]) returns void language plpgsql security invoker set search_path='' as $$
declare v_path text; v_index integer:=0;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if p_title is null or char_length(trim(p_title)) not between 5 and 120 or p_description is null or char_length(trim(p_description)) not between 20 and 10000 or p_price is null or p_price<0 or p_price::text in ('NaN','Infinity','-Infinity') or p_paths is null or cardinality(p_paths)>10 then raise exception 'Invalid listing details'; end if;
 if cardinality(p_paths)<>(select count(distinct x) from unnest(p_paths) x) then raise exception 'Duplicate or invalid photographs'; end if;
 update public.listings set title=trim(p_title),description=trim(p_description),price=p_price,status='pending_review' where id=p_id and seller_id=auth.uid() and status in ('draft','active','rejected','pending_review');
 if not found then raise exception 'Listing cannot be edited'; end if;
 foreach v_path in array p_paths loop
 if split_part(v_path,'/',1)<>auth.uid()::text or split_part(v_path,'/',2)<>p_id::text or not exists(select 1 from storage.objects where bucket_id='listing-images' and name=v_path) then raise exception 'Invalid photograph'; end if;
 end loop;
 delete from public.listing_images where listing_id=p_id;
 foreach v_path in array p_paths loop
 insert into public.listing_images(listing_id,storage_path,alt_text,sort_order) values(p_id,v_path,trim(p_title),v_index); v_index:=v_index+1;
 end loop;
end; $$;
revoke all on function public.edit_merk_listing(uuid,text,text,numeric,text[]) from public,anon;
grant execute on function public.edit_merk_listing(uuid,text,text,numeric,text[]) to authenticated;
-- Allow repeated rejection of the same listing.
grant update on public.listing_decisions to authenticated;
drop policy if exists decision_update on public.listing_decisions;
create policy decision_update on public.listing_decisions for update to authenticated using (public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator')) with check ((public.has_role(auth.uid(),'owner') or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'moderator')) and exists(select 1 from public.listings l where l.id=listing_id and l.seller_id=listing_decisions.seller_id and l.status='rejected'));
create or replace function public.review_merk_listing(p_id uuid,p_approve boolean,p_reason text default '') returns void language plpgsql security invoker set search_path='' as $$
declare v_seller uuid;
begin
 if not (coalesce(public.has_role(auth.uid(),'owner'),false) or coalesce(public.has_role(auth.uid(),'admin'),false) or coalesce(public.has_role(auth.uid(),'moderator'),false)) then raise exception 'Staff access required'; end if;
 if p_approve is null then raise exception 'Choose a decision'; end if;
 if not p_approve and (p_reason is null or char_length(trim(p_reason)) not between 1 and 500) then raise exception 'Enter a rejection reason (1–500 characters)'; end if;
 update public.listings set status=case when p_approve then 'active'::public.listing_status else 'rejected'::public.listing_status end where id=p_id and status='pending_review' returning seller_id into v_seller;
 if not found then raise exception 'Listing is no longer pending review'; end if;
 if not p_approve then insert into public.listing_decisions(listing_id,seller_id,reason) values(p_id,v_seller,trim(p_reason)) on conflict(listing_id) do update set reason=excluded.reason,decided_at=now(); end if;
end; $$;
revoke all on function public.review_merk_listing(uuid,boolean,text) from public,anon;
grant execute on function public.review_merk_listing(uuid,boolean,text) to authenticated;
notify pgrst, 'reload schema';
commit;
