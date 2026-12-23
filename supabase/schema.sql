-- ---------------------------------------------------------------------------
-- Plus One Accountancy — Supabase schema (two-product storefront)
-- Run this once in the Supabase SQL editor (or with `supabase db push`).
--
-- Security model:
--   * Server (service role) writes orders and enrollments.
--   * Students can read only their own rows.
--   * Students can write only their own lesson progress.
--   * Enrollment is NOT tied to any payment redirect: only the server creates it.
--   * Each product ('full_course', 'one_shot_course') is a separate entitlement.
--     Buying one product never grants access to the other.
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto;

-- Orders: one row per checkout attempt. Amount and product are stored at order time.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null,
  phone text,
  product_id text not null default 'full_course'
    check (product_id in ('full_course', 'one_shot_course')),
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR',
  provider text not null,
  provider_order_id text unique,
  provider_payment_id text,
  status text not null default 'created' check (status in ('created', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists orders_user_id_idx on public.orders (user_id);

-- Enrollments: one row per (student, product). The composite unique constraint
-- prevents duplicate access AND keeps the two products independent.
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  order_id uuid not null references public.orders (id),
  product_id text not null default 'full_course'
    check (product_id in ('full_course', 'one_shot_course')),
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists enrollments_user_product_idx on public.enrollments (user_id, product_id);

-- Lesson progress for the student dashboards (both products; lesson ids are namespaced:
-- full-course ids look like 'ch01-l01', one-shot ids look like 'os-ch01').
create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null,
  completed_at timestamptz,
  last_viewed_at timestamptz,
  primary key (user_id, lesson_id)
);

alter table public.orders enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;

-- Students read only their own orders. No client-side insert or update policies:
-- orders are created and updated by the server with the service role key.
drop policy if exists "Students read own orders" on public.orders;
create policy "Students read own orders" on public.orders
  for select using (auth.uid() = user_id);

-- Students read only their own enrollments. Created by the server only.
drop policy if exists "Students read own enrollment" on public.enrollments;
create policy "Students read own enrollment" on public.enrollments
  for select using (auth.uid() = user_id);

-- Students read and write only their own lesson progress.
drop policy if exists "Students read own progress" on public.lesson_progress;
create policy "Students read own progress" on public.lesson_progress
  for select using (auth.uid() = user_id);

drop policy if exists "Students insert own progress" on public.lesson_progress;
create policy "Students insert own progress" on public.lesson_progress
  for insert with check (auth.uid() = user_id);

drop policy if exists "Students update own progress" on public.lesson_progress;
create policy "Students update own progress" on public.lesson_progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- MIGRATION from the single-product schema (run only if the old tables exist):
--
--   alter table public.orders add column if not exists product_id text not null default 'full_course';
--   alter table public.orders add constraint orders_product_id_check
--     check (product_id in ('full_course', 'one_shot_course'));
--
--   -- Old enrollments were full-course purchases; tag them, then swap the unique key.
--   alter table public.enrollments add column if not exists product_id text not null default 'full_course';
--   update public.enrollments set product_id = 'full_course' where product_id is null;
--   alter table public.enrollments add constraint enrollments_product_id_check
--     check (product_id in ('full_course', 'one_shot_course'));
--   alter table public.enrollments drop constraint if exists enrollments_user_id_key;
--   alter table public.enrollments add constraint enrollments_user_product_key unique (user_id, product_id);
--   create index if not exists enrollments_user_product_idx on public.enrollments (user_id, product_id);
-- ---------------------------------------------------------------------------
