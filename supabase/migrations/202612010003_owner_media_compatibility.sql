alter table public.media_assets
  alter column byte_size drop not null;

create or replace function public.sync_owner_app_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"owner"}'::jsonb
  where id = new.user_id;
  return new;
end;
$$;

revoke all on function public.sync_owner_app_role() from public;

drop trigger if exists owner_users_sync_app_role on public.owner_users;
create trigger owner_users_sync_app_role
after insert or update on public.owner_users
for each row execute function public.sync_owner_app_role();

update auth.users u
set raw_app_meta_data = coalesce(u.raw_app_meta_data, '{}'::jsonb) || '{"role":"owner"}'::jsonb
from public.owner_users o
where u.id = o.user_id;

create or replace function public.cleanup_visual_gallery_links()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  gallery_entity_type text := tg_argv[0];
begin
  delete from public.visual_gallery_media
  where entity_type = gallery_entity_type and entity_id = old.id;
  return old;
end;
$$;

revoke all on function public.cleanup_visual_gallery_links() from public;

drop trigger if exists visual_collection_gallery_cleanup on public.visual_collections;
create trigger visual_collection_gallery_cleanup
after delete on public.visual_collections
for each row execute function public.cleanup_visual_gallery_links('collection');

drop trigger if exists collection_item_gallery_cleanup on public.collection_items;
create trigger collection_item_gallery_cleanup
after delete on public.collection_items
for each row execute function public.cleanup_visual_gallery_links('collection_item');

drop trigger if exists wedding_theme_gallery_cleanup on public.wedding_themes;
create trigger wedding_theme_gallery_cleanup
after delete on public.wedding_themes
for each row execute function public.cleanup_visual_gallery_links('wedding_theme');
