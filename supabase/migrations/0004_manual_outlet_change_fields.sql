alter table public.noo_outlet_change_requests alter column outlet_id drop not null;
alter table public.noo_outlet_change_requests add column if not exists customer_number text;
alter table public.noo_outlet_change_requests add column if not exists customer_name text;
alter table public.noo_outlet_change_requests add column if not exists old_value text;
alter table public.noo_outlet_change_requests add column if not exists new_value text;
alter table public.noo_outlet_change_requests add column if not exists evidence_path text;
create index if not exists noo_outlet_change_requests_customer_idx on public.noo_outlet_change_requests(customer_number);
