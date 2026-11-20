alter table public.profiles drop constraint if exists profiles_full_name_len;
alter table public.profiles add constraint profiles_full_name_len
  check (full_name is null or char_length(trim(full_name)) between 1 and 80)
  not valid;

alter table public.profiles drop constraint if exists profiles_phone_format;
alter table public.profiles add constraint profiles_phone_format
  check (phone is null or phone ~ '^01[3-9][0-9]{8}$')
  not valid;

-- Signup no longer fails on a very long name, and Google's "name" is used too
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    left(
      nullif(
        trim(coalesce(
          new.raw_user_meta_data->>'full_name',
          new.raw_user_meta_data->>'name',
          ''
        )),
        ''
      ),
      80
    ),
    case
      when new.raw_user_meta_data->>'role' = 'shopkeeper'
        then 'shopkeeper'::public.user_role
      else 'customer'::public.user_role
    end
  );
  return new;
end;
$$;
