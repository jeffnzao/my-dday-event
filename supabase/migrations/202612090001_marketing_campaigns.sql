create table public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  draft_content jsonb not null,
  draft_media_id uuid references public.media_assets(id) on delete restrict,
  published_content jsonb,
  published_media_id uuid references public.media_assets(id) on delete restrict,
  enabled boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  priority integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.marketing_campaigns enable row level security;
revoke all on public.marketing_campaigns from anon, authenticated;
grant select (id, published_content, published_media_id, enabled, starts_at, ends_at, priority)
  on public.marketing_campaigns to anon, authenticated;
create policy "public read current campaigns" on public.marketing_campaigns
  for select to anon, authenticated using (
    enabled and published_content is not null
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
  );
