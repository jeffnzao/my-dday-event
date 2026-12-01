create table if not exists public.wysiwyg_drafts (
  singleton boolean primary key default true check (singleton),
  home_content jsonb not null default '{}'::jsonb,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

create table if not exists public.wysiwyg_publication_log (
  id bigint generated always as identity primary key,
  entity_key text not null,
  published_content jsonb not null,
  actor_user_id uuid,
  created_at timestamptz not null default now()
);

alter table public.wysiwyg_drafts enable row level security;
alter table public.wysiwyg_publication_log enable row level security;

revoke all on public.wysiwyg_drafts, public.wysiwyg_publication_log from anon, authenticated;

create policy "owners manage wysiwyg drafts"
  on public.wysiwyg_drafts for all to authenticated
  using ((select public.is_owner()))
  with check ((select public.is_owner()));

create policy "owners read wysiwyg publication log"
  on public.wysiwyg_publication_log for select to authenticated
  using ((select public.is_owner()));
