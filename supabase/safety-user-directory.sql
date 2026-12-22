begin;
create or replace function public.merk_safety_user_directory(p_offset integer default 0)
returns table(user_id uuid, display_name text, email text, phone text)
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not coalesce(public.merk_safety_staff(),false) then raise exception 'Action not authorized' using errcode='42501'; end if;
 return query select u.id, coalesce(p.display_name::text, u.raw_user_meta_data->>'display_name',''), u.email::text, u.phone::text
 from auth.users u left join public.profiles p on p.id=u.id
 where u.id<>auth.uid() and not coalesce(public.has_role(u.id,'owner'),false) and not coalesce(public.has_role(u.id,'admin'),false)
 order by u.created_at desc,u.id limit 100 offset greatest(coalesce(p_offset,0),0);
end $$;
revoke all on function public.merk_safety_user_directory(integer) from public,anon;
grant execute on function public.merk_safety_user_directory(integer) to authenticated;
notify pgrst,'reload schema';
commit;
