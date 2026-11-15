-- Disposable email blocklist
create table if not exists public.blocked_email_domains (
  domain text primary key check (domain = lower(domain))
);


alter table public.blocked_email_domains enable row level security;
revoke all on public.blocked_email_domains from anon, authenticated;

insert into public.blocked_email_domains (domain) values
  ('mailinator.com'), ('guerrillamail.com'), ('guerrillamail.net'),
  ('sharklasers.com'), ('10minutemail.com'), ('temp-mail.org'),
  ('tempmail.com'), ('yopmail.com'), ('trashmail.com'), ('getnada.com'),
  ('maildrop.cc'), ('dispostable.com'), ('fakeinbox.com'), ('mohmal.com'),
  ('throwawaymail.com'), ('mintemail.com'), ('tempinbox.com'),
  ('moakt.com'), ('burnermail.io'), ('emailondeck.com')
on conflict do nothing;

-- Supabase Auth Hook
create or replace function public.hook_block_disposable_email(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_domain text;
begin
  v_domain := lower(split_part(coalesce(event->'user'->>'email', ''), '@', 2));

  if v_domain <> '' and exists (
    select 1 from public.blocked_email_domains b
    where v_domain = b.domain or v_domain like ('%.' || b.domain)
  ) then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', 'Disposable email addresses are not allowed.'
      )
    );
  end if;

  return '{}'::jsonb;
end;
$$;

grant execute on function public.hook_block_disposable_email(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_block_disposable_email(jsonb) from authenticated, anon, public;
