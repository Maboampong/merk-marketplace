begin;
create or replace function public.merk_safety_user_search(p_query text)
returns table(user_id uuid, display_name text)
language plpgsql stable security definer set search_path='' as $$
declare q text := lower(btrim(coalesce(p_query,'')));
begin
 if auth.uid() is null or not coalesce(public.merk_safety_staff(),false) then raise exception 'Action not authorized' using errcode='42501'; end if;
 if char_length(q)<2 or char_length(q)>120 then return; end if;
 return query select u.id, coalesce(p.display_name::text,u.raw_user_meta_data->>'display_name','')
 from auth.users u left join public.profiles p on p.id=u.id
 where u.id<>auth.uid() and not coalesce(public.has_role(u.id,'owner'),false) and not coalesce(public.has_role(u.id,'admin'),false)
 and (strpos(lower(coalesce(p.display_name::text,u.raw_user_meta_data->>'display_name','')),q)>0 or strpos(u.id::text,q)>0)
 order by case when u.id::text=q then 0 when lower(coalesce(p.display_name::text,u.raw_user_meta_data->>'display_name',''))=q then 1 when strpos(lower(coalesce(p.display_name::text,u.raw_user_meta_data->>'display_name','')),q)=1 or strpos(u.id::text,q)=1 then 2 else 3 end,u.created_at desc,u.id limit 20;
end $$;
revoke all on function public.merk_safety_user_search(text) from public,anon,authenticated;
grant execute on function public.merk_safety_user_search(text) to authenticated;
notify pgrst,'reload schema';
commit;
