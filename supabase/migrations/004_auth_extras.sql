create or replace function public.become_shopkeeper()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  update public.profiles
  set role = 'shopkeeper'
  where id = auth.uid() and role = 'customer';
end;
$$;

revoke all on function public.become_shopkeeper() from public, anon;
grant execute on function public.become_shopkeeper() to authenticated;
