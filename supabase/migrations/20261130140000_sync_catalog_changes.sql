-- user_inventory and project_items keep a copy of each catalog item's name,
-- image and category. Push catalog edits into those copies, so the app and the
-- public share pages (api/share.js) stay in step with the equipment table.

create or replace function public.sync_equipment_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.user_inventory
     set name = coalesce(new.name, name),
         category = coalesce(new.category, category),
         image_url = new.image_url
   where equipment_id = new."UUID";

  update public.project_items
     set name = coalesce(new.name, name),
         category = coalesce(new.category, category),
         image_url = new.image_url
   where equipment_id = new."UUID";

  return new;
end;
$$;

revoke execute on function public.sync_equipment_changes() from public, anon, authenticated;

drop trigger if exists sync_equipment_changes on public.equipment;
create trigger sync_equipment_changes
  after update of name, image_url, category on public.equipment
  for each row
  when (old.name is distinct from new.name
     or old.image_url is distinct from new.image_url
     or old.category is distinct from new.category)
  execute function public.sync_equipment_changes();

-- One-off catch-up for rows that went stale before the trigger existed.
update public.user_inventory t
   set name = coalesce(e.name, t.name),
       category = coalesce(e.category, t.category),
       image_url = e.image_url
  from public.equipment e
 where t.equipment_id = e."UUID"
   and (t.name, t.category, t.image_url)
       is distinct from (coalesce(e.name, t.name), coalesce(e.category, t.category), e.image_url);

update public.project_items t
   set name = coalesce(e.name, t.name),
       category = coalesce(e.category, t.category),
       image_url = e.image_url
  from public.equipment e
 where t.equipment_id = e."UUID"
   and (t.name, t.category, t.image_url)
       is distinct from (coalesce(e.name, t.name), coalesce(e.category, t.category), e.image_url);
