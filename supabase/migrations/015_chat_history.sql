alter table public.conversations
  add column if not exists customer_cleared_at timestamptz,
  add column if not exists shop_cleared_at timestamptz;

-- Each side only sees messages newer than the moment it cleared the chat
drop policy if exists "messages_select" on public.messages;
create policy "messages_select" on public.messages
  for select to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and (
          (
            c.customer_id = auth.uid()
            and messages.created_at
                > coalesce(c.customer_cleared_at, '-infinity'::timestamptz)
          )
          or (
            exists (
              select 1 from public.shops s
              where s.id = c.shop_id and s.owner_id = auth.uid()
            )
            and messages.created_at
                > coalesce(c.shop_cleared_at, '-infinity'::timestamptz)
          )
        )
    )
  );

create or replace function public.clear_conversation(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conv public.conversations%rowtype;
  v_owner uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select * into v_conv from public.conversations where id = p_id;
  if not found then
    raise exception 'conversation not found';
  end if;

  select owner_id into v_owner from public.shops where id = v_conv.shop_id;

  if auth.uid() = v_conv.customer_id then
    update public.conversations
    set customer_cleared_at = clock_timestamp(), customer_unread = 0
    where id = p_id;
  elsif auth.uid() is not distinct from v_owner then
    update public.conversations
    set shop_cleared_at = clock_timestamp(), shop_unread = 0
    where id = p_id;
  else
    raise exception 'conversation not found';
  end if;

  -- Messages that both sides have cleared are removed for good
  delete from public.messages m
  using public.conversations c
  where c.id = p_id
    and m.conversation_id = c.id
    and c.customer_cleared_at is not null
    and c.shop_cleared_at is not null
    and m.created_at <= least(c.customer_cleared_at, c.shop_cleared_at);
end;
$$;

revoke all on function public.clear_conversation(uuid) from public, anon;
grant execute on function public.clear_conversation(uuid) to authenticated;

-- The inbox lists only chats that still have a message visible to the caller
create or replace function public.list_conversations()
returns table (
  id uuid,
  shop_id uuid,
  shop_name text,
  shop_image_url text,
  customer_name text,
  as_shop boolean,
  last_message_at timestamptz,
  last_message_preview text,
  unread int
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.shop_id, s.name, s.image_url,
         nullif(trim(p.full_name), ''),
         (s.owner_id = auth.uid()),
         lm.created_at,
         lm.preview,
         case when s.owner_id = auth.uid()
              then c.shop_unread else c.customer_unread end
  from public.conversations c
  join public.shops s on s.id = c.shop_id
  join public.profiles p on p.id = c.customer_id
  cross join lateral (
    select m.created_at,
           left(regexp_replace(m.body, '\s+', ' ', 'g'), 120) as preview
    from public.messages m
    where m.conversation_id = c.id
      and m.created_at > coalesce(
        case when s.owner_id = auth.uid()
             then c.shop_cleared_at else c.customer_cleared_at end,
        '-infinity'::timestamptz
      )
    order by m.created_at desc
    limit 1
  ) lm
  where c.customer_id = auth.uid() or s.owner_id = auth.uid()
  order by lm.created_at desc
  limit 100;
$$;
