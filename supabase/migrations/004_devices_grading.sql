-- ============================================================
-- Phase 4: Device catalogue fields (grade, specs, warranty)
-- Safe to run once on top of 001-003. Existing rows get defaults.
-- ============================================================

alter table public.products
  add column if not exists brand           text,
  add column if not exists model           text,
  add column if not exists storage         text,
  add column if not exists condition_grade text not null default 'new',
  add column if not exists warranty_days   integer not null default 30,
  add column if not exists image_url       text;

alter table public.products
  drop constraint if exists products_condition_grade_check;
alter table public.products
  add constraint products_condition_grade_check
  check (condition_grade in ('new', 'excellent', 'good', 'fair'));

create index if not exists products_category_idx on public.products (category) where is_available;
