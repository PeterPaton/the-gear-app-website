-- A shared inventory keeps the folders from the Inventory page. Each item now
-- says which folder it is in: its position and name, or nulls when it is in
-- none. No folder or item ids are sent. api/share.js does the A–Z ordering.

create or replace function public.get_shared_kit(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.shared_lists;
  p public.projects;
  items jsonb;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{20}$' then
    return null;
  end if;

  select * into s from public.shared_lists where token = p_token and active;
  if not found then
    return null;
  end if;

  if s.kind = 'inventory' then
    -- Folders in the order the app lists them (newest first). An item listed
    -- in more than one goes in the last of them, as it does in the app.
    with folders as (
      select ug.name, ug.item_ids,
             row_number() over (order by ug.created_at desc, ug.id) as pos
        from public.user_groups ug
       where ug.user_id = s.user_id
    )
    select coalesce(
             jsonb_agg(
               jsonb_build_object(
                 'name', ui.name,
                 'image_url', ui.image_url,
                 'category', ui.category,
                 'qty', coalesce(ui.qty, 1),
                 'folder', f.pos,
                 'folder_name', f.name
               ) order by ui.created_at
             ),
             '[]'::jsonb
           )
      into items
      from public.user_inventory ui
      left join lateral (
        select folders.pos, folders.name
          from folders
         where folders.item_ids ? ui.id::text
         order by folders.pos desc
         limit 1
      ) f on true
     where ui.user_id = s.user_id;

    update public.shared_lists
       set views = views + 1, last_viewed_at = now()
     where token = p_token;

    return jsonb_build_object(
      'kind', 'inventory',
      'name', coalesce(nullif(btrim(s.title), ''), 'Inventory'),
      'items', items
    );
  end if;

  select * into p from public.projects where id = s.project_id;
  if not found then
    return null;
  end if;

  select coalesce(
           jsonb_agg(
             jsonb_build_object(
               'name', pi.name,
               'image_url', pi.image_url,
               'category', pi.category,
               'qty', coalesce(pi.qty, 1)
             ) order by pi.created_at
           ),
           '[]'::jsonb
         )
    into items
    from public.project_items pi
   where pi.project_id = p.id;

  update public.shared_lists
     set views = views + 1, last_viewed_at = now()
   where token = p_token;

  return jsonb_build_object(
    'kind', 'project',
    'name', p.name,
    'status', p.status,
    'client', case when s.show_client then p.client end,
    'location', case when s.show_location then p.location end,
    'shoot', case when s.show_dates then p.shoot end,
    'items', items
  );
end;
$$;

revoke all on function public.get_shared_kit(text) from public;
grant execute on function public.get_shared_kit(text) to anon, authenticated;
