-- ============================================================
-- Phase 5: guest checkout, delivery code, runner approval
-- Run once, after 001-004.
-- ============================================================

-- Guest orders: no customer account, just name + phone + a private tracking link
alter table public.orders alter column customer_id drop not null;

alter table public.orders
  add column if not exists guest_name     text,
  add column if not exists guest_phone    text,
  add column if not exists tracking_token text not null default replace(gen_random_uuid()::text, '-', ''),
  add column if not exists code_attempts  integer not null default 0;

create unique index if not exists orders_tracking_token_key on public.orders (tracking_token);

-- OneMoney replaces ZiP-IT (the Paynow SDK supports EcoCash and OneMoney)
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders
  add constraint orders_payment_method_check
  check (payment_method in ('ecocash', 'onemoney', 'zipit', 'card'));

-- Delivery codes live in their own table with RLS on and NO policies,
-- so only the server (service role key) can read them. Runners and sellers cannot.
create table if not exists public.order_secrets (
  order_id      uuid primary key references public.orders(id) on delete cascade,
  delivery_code text not null,
  created_at    timestamptz not null default now()
);
alter table public.order_secrets enable row level security;

-- Runner approval: only approved couriers can see or claim jobs.
-- Approve a runner in Supabase: Table Editor > profiles > set is_approved = true.
alter table public.profiles add column if not exists is_approved boolean not null default false;

drop policy if exists "orders: courier claims available" on public.orders;
create policy "orders: courier claims available"
  on public.orders for update
  using (
    courier_id is null
    and status = 'confirmed'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'courier' and p.is_approved
    )
  );

drop policy if exists "orders: approved courier sees available" on public.orders;
create policy "orders: approved courier sees available"
  on public.orders for select
  using (
    courier_id is null
    and status in ('confirmed', 'preparing')
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'courier' and p.is_approved
    )
  );
