alter table if exists public.media_assets
  add column if not exists src text not null default '',
  add column if not exists storage_bucket text,
  add column if not exists storage_object_path text;

alter table if exists public.media_assets
  alter column object_path drop not null,
  alter column mime_type drop not null,
  alter column file_name drop not null,
  alter column byte_size drop not null,
  alter column media_type drop not null;

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  alt_text text not null default '',
  src text not null default '',
  mime_type text,
  byte_size bigint,
  storage_bucket text,
  storage_object_path text,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cms_audit_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.visual_collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  title text not null,
  description text not null default '',
  complementary_text text not null default '',
  cover_media_id uuid references public.media_assets(id) on delete set null,
  category text,
  display_order integer not null default 0 check (display_order >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.collection_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.visual_collections(id) on delete cascade,
  product_id text references public.products(id) on delete set null,
  title text not null,
  description text not null default '',
  cover_media_id uuid references public.media_assets(id) on delete set null,
  display_order integer not null default 0 check (display_order >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wedding_themes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  title text not null,
  description text not null default '',
  cover_media_id uuid references public.media_assets(id) on delete set null,
  display_order integer not null default 0 check (display_order >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.visual_gallery_media (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('collection', 'collection_item', 'wedding_theme')),
  entity_id uuid not null,
  media_id uuid not null references public.media_assets(id) on delete restrict,
  display_order integer not null default 0 check (display_order >= 0),
  created_at timestamptz not null default now(),
  unique (entity_type, entity_id, media_id)
);

create index if not exists visual_collections_status_order_idx
  on public.visual_collections(status, display_order);
create index if not exists collection_items_collection_order_idx
  on public.collection_items(collection_id, status, display_order);
create index if not exists wedding_themes_status_order_idx
  on public.wedding_themes(status, display_order);
create index if not exists visual_gallery_media_entity_order_idx
  on public.visual_gallery_media(entity_type, entity_id, display_order);

alter table public.media_assets enable row level security;
alter table public.cms_audit_log enable row level security;
alter table public.visual_collections enable row level security;
alter table public.collection_items enable row level security;
alter table public.wedding_themes enable row level security;
alter table public.visual_gallery_media enable row level security;

revoke all on public.media_assets, public.visual_collections, public.collection_items,
  public.wedding_themes, public.visual_gallery_media, public.cms_audit_log
  from anon, authenticated;
revoke all on sequence public.cms_audit_log_id_seq from anon, authenticated;

grant select on public.media_assets to anon, authenticated;
grant select on public.visual_collections to anon, authenticated;
grant select on public.collection_items to anon, authenticated;
grant select on public.wedding_themes to anon, authenticated;
grant select on public.visual_gallery_media to anon, authenticated;

create policy "owners manage visual audit"
  on public.cms_audit_log for all to authenticated
  using ((select public.is_owner()))
  with check ((select public.is_owner()));

create policy "owners manage visual media"
  on public.media_assets for all to authenticated
  using ((select public.is_owner()))
  with check ((select public.is_owner()));

create policy "public read published visual media"
  on public.media_assets for select to anon, authenticated
  using (status = 'published');

create policy "owners manage visual collections"
  on public.visual_collections for all to authenticated
  using ((select public.is_owner()))
  with check ((select public.is_owner()));

create policy "public read published visual collections"
  on public.visual_collections for select to anon, authenticated
  using (status = 'published');

create policy "owners manage collection items"
  on public.collection_items for all to authenticated
  using ((select public.is_owner()))
  with check ((select public.is_owner()));

create policy "public read published collection items"
  on public.collection_items for select to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.visual_collections c
      where c.id = collection_items.collection_id and c.status = 'published'
    )
  );

create policy "owners manage wedding themes"
  on public.wedding_themes for all to authenticated
  using ((select public.is_owner()))
  with check ((select public.is_owner()));

create policy "public read published wedding themes"
  on public.wedding_themes for select to anon, authenticated
  using (status = 'published');

create policy "owners manage visual gallery links"
  on public.visual_gallery_media for all to authenticated
  using ((select public.is_owner()))
  with check ((select public.is_owner()));

create policy "public read visual gallery links"
  on public.visual_gallery_media for select to anon, authenticated
  using (
    (entity_type = 'wedding_theme' and exists (
      select 1 from public.wedding_themes t
      where t.id = visual_gallery_media.entity_id and t.status = 'published'
    ))
    or
    (entity_type = 'collection' and exists (
      select 1 from public.visual_collections c
      where c.id = visual_gallery_media.entity_id and c.status = 'published'
    ))
    or
    (entity_type = 'collection_item' and exists (
      select 1 from public.collection_items i
      where i.id = visual_gallery_media.entity_id and i.status = 'published'
    ))
  );
