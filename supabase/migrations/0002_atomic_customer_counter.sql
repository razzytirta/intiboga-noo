create or replace function public.reserve_customer_number(
  p_branch_id uuid,
  p_workplace_code text,
  p_user_id uuid
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_last integer;
  v_next integer;
  v_code text;
begin
  insert into public.branch_customer_counters(branch_id, last_customer_code, last_updated_by, last_updated_at)
  values (p_branch_id, null, p_user_id, now())
  on conflict (branch_id) do nothing;

  select coalesce(nullif(regexp_replace(last_customer_code, '^C[0-9]{3}', ''), '')::integer, 0)
    into v_last
    from public.branch_customer_counters
   where branch_id = p_branch_id
   for update;

  v_next := v_last + 1;
  v_code := 'C' || p_workplace_code || lpad(v_next::text, 4, '0');

  update public.branch_customer_counters
     set last_customer_code = v_code, last_updated_by = p_user_id, last_updated_at = now()
   where branch_id = p_branch_id;

  return v_code;
end;
$$;

revoke all on function public.reserve_customer_number(uuid, text, uuid) from public;
grant execute on function public.reserve_customer_number(uuid, text, uuid) to service_role;
