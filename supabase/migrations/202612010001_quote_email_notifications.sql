create table if not exists public.request_email_notifications (
  request_id uuid not null references public.requests(id) on delete cascade,
  recipient_type text not null check (recipient_type in ('owner', 'customer')),
  recipient_email text not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  provider_message_id text,
  last_error text,
  last_attempt_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (request_id, recipient_type)
);

create index if not exists request_email_notifications_status_idx
  on public.request_email_notifications(status, updated_at);

alter table public.request_email_notifications enable row level security;
revoke all on public.request_email_notifications from anon, authenticated;

create policy "owners manage quote email notifications"
  on public.request_email_notifications for all to authenticated
  using ((select public.is_owner()))
  with check ((select public.is_owner()));
