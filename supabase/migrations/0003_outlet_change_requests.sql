create type public.noo_change_status as enum ('DRAFT','SM_REVIEW','SM_REVISION','SM_REJECTED','GM_REVIEW','GM_REVISION','GM_REJECTED','APPROVED');

create table if not exists public.noo_outlet_change_requests (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references public.noo_outlets(id) on delete cascade,
  requested_by uuid not null references public.profiles(id),
  change_type text not null check (change_type in ('DATA','PAYMENT','CREDIT_LIMIT','BANK','ROUTE','STATUS')),
  proposed_changes jsonb not null default '{}'::jsonb,
  reason text not null,
  status public.noo_change_status not null default 'SM_REVIEW',
  reviewed_by_sm uuid references public.profiles(id),
  reviewed_by_gm uuid references public.profiles(id),
  sm_notes text,
  gm_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists noo_outlet_change_requests_outlet_idx on public.noo_outlet_change_requests(outlet_id);
create index if not exists noo_outlet_change_requests_status_idx on public.noo_outlet_change_requests(status);
alter table public.noo_outlet_change_requests enable row level security;
create policy "change request scoped read" on public.noo_outlet_change_requests for select using (public.noo_is_admin() or requested_by=auth.uid() or reviewed_by_sm=auth.uid() or reviewed_by_gm=auth.uid() or public.noo_has_role('SALES_MANAGER') or public.noo_has_role('GENERAL_MANAGER'));
