-- Phase 12: Integrations (Razorpay, WhatsApp Cloud API, Notifications, Support Tickets, Reviews, Announcements)

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id text not null,
  razorpay_order_id text not null,
  razorpay_payment_id text not null,
  signature_verified boolean not null default false,
  amount numeric(10, 2) not null check (amount >= 0),
  currency text not null default 'INR',
  status text not null check (status in ('Pending', 'Verified', 'Failed', 'Refunded')),
  created_at timestamptz not null default now()
);

create table if not exists public.whatsapp_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null,
  body text not null,
  language text not null default 'en',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  order_id text,
  channel text not null check (channel in ('in_app', 'email', 'sms', 'whatsapp')),
  recipient text not null,
  title text not null,
  message text not null,
  status text not null default 'Sent' check (status in ('Queued', 'Sent', 'Delivered', 'Failed')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.customer_queries (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  contact text not null,
  order_id text,
  category text not null check (category in ('Order Delay', 'Missing Item', 'Billing / GST', 'Corporate Catering', 'Other')),
  subject text not null,
  message text not null,
  status text not null default 'Open' check (status in ('Open', 'In Progress', 'Resolved')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  company_and_tower text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  ordered_item text not null,
  is_approved boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  badge text not null default 'Campus Update',
  target_building text not null default 'All Buildings',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.payment_transactions enable row level security;
alter table public.whatsapp_templates enable row level security;
alter table public.notification_logs enable row level security;
alter table public.customer_queries enable row level security;
alter table public.reviews enable row level security;
alter table public.announcements enable row level security;

create policy "Public read active announcements"
  on public.announcements for select
  using (is_active = true);

create policy "Public read approved reviews"
  on public.reviews for select
  using (is_approved = true);

create policy "Users insert own reviews"
  on public.reviews for insert
  to authenticated
  with check (auth.uid() = user_id or user_id is null);

create policy "Users manage own support tickets"
  on public.customer_queries for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users create support tickets"
  on public.customer_queries for insert
  to authenticated
  with check (auth.uid() = user_id or user_id is null);

create policy "Users read own notifications"
  on public.notification_logs for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Staff manage integrations data"
  on public.payment_transactions for all
  to authenticated
  using (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('super_admin', 'operations_admin')
    )
  );
