-- AKSYORA initial Supabase/PostgreSQL schema
-- DESIGN MIGRATION ONLY: review and run in a Supabase project owned by the project owner.
-- Do not use real employee data until policies have been tested independently.

create extension if not exists pgcrypto;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 160),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'hr_admin', 'manager', 'employee')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id),
  unique (id, organization_id)
);

create index if not exists memberships_user_active_idx
  on public.memberships(user_id, organization_id) where status = 'active';

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  employee_code text not null,
  full_name text not null check (length(trim(full_name)) between 1 and 160),
  work_email text,
  department text,
  manager_id uuid,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, employee_code),
  unique (organization_id, id),
  foreign key (organization_id, manager_id)
    references public.employees(organization_id, id)
);

create table if not exists public.attendance_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  employee_id uuid not null,
  work_date date not null,
  status text not null check (status in ('present', 'absent', 'leave', 'holiday')),
  recorded_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (organization_id, employee_id, work_date),
  foreign key (organization_id, employee_id)
    references public.employees(organization_id, id) on delete cascade
);

create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  employee_id uuid not null,
  leave_type text not null check (length(trim(leave_type)) between 1 and 60),
  start_date date not null,
  end_date date not null,
  reason text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  approver_user_id uuid references auth.users(id),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (end_date >= start_date),
  foreign key (organization_id, employee_id)
    references public.employees(organization_id, id) on delete cascade
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_user_id uuid references auth.users(id),
  entity_type text not null,
  entity_id uuid,
  action text not null,
  created_at timestamptz not null default now()
);

create index if not exists employees_org_idx on public.employees(organization_id);
create index if not exists attendance_org_date_idx on public.attendance_entries(organization_id, work_date);
create index if not exists leave_org_status_idx on public.leave_requests(organization_id, status);

-- Security-definer helper avoids recursive RLS evaluation on memberships.
create or replace function public.has_org_role(target_org uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.organization_id = target_org
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = any(allowed_roles)
  );
$$;

revoke all on function public.has_org_role(uuid, text[]) from public;
grant execute on function public.has_org_role(uuid, text[]) to authenticated;

alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.employees enable row level security;
alter table public.attendance_entries enable row level security;
alter table public.leave_requests enable row level security;
alter table public.audit_logs enable row level security;

-- A signed-in user can see only their own membership rows.
drop policy if exists memberships_select_self on public.memberships;
create policy memberships_select_self on public.memberships
for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists organizations_select_member on public.organizations;
create policy organizations_select_member on public.organizations
for select to authenticated
using (public.has_org_role(id, array['owner','hr_admin','manager','employee']));

drop policy if exists employees_select_member on public.employees;
create policy employees_select_member on public.employees
for select to authenticated
using (public.has_org_role(organization_id, array['owner','hr_admin','manager','employee']));

drop policy if exists employees_insert_hr on public.employees;
create policy employees_insert_hr on public.employees
for insert to authenticated
with check (public.has_org_role(organization_id, array['owner','hr_admin']));

drop policy if exists employees_update_hr on public.employees;
create policy employees_update_hr on public.employees
for update to authenticated
using (public.has_org_role(organization_id, array['owner','hr_admin']))
with check (public.has_org_role(organization_id, array['owner','hr_admin']));

drop policy if exists employees_delete_owner on public.employees;
create policy employees_delete_owner on public.employees
for delete to authenticated
using (public.has_org_role(organization_id, array['owner']));

drop policy if exists attendance_select_member on public.attendance_entries;
create policy attendance_select_member on public.attendance_entries
for select to authenticated
using (public.has_org_role(organization_id, array['owner','hr_admin','manager','employee']));

drop policy if exists attendance_write_hr on public.attendance_entries;
create policy attendance_write_hr on public.attendance_entries
for all to authenticated
using (public.has_org_role(organization_id, array['owner','hr_admin']))
with check (public.has_org_role(organization_id, array['owner','hr_admin']));

drop policy if exists leave_select_member on public.leave_requests;
create policy leave_select_member on public.leave_requests
for select to authenticated
using (public.has_org_role(organization_id, array['owner','hr_admin','manager','employee']));

drop policy if exists leave_create_member on public.leave_requests;
create policy leave_create_member on public.leave_requests
for insert to authenticated
with check (
  public.has_org_role(organization_id, array['owner','hr_admin','manager','employee'])
  and exists (
    select 1 from public.memberships m
    join public.employees e on e.organization_id = m.organization_id
    where m.organization_id = leave_requests.organization_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and e.id = leave_requests.employee_id
  )
);

drop policy if exists leave_decide_hr on public.leave_requests;
create policy leave_decide_hr on public.leave_requests
for update to authenticated
using (public.has_org_role(organization_id, array['owner','hr_admin']))
with check (public.has_org_role(organization_id, array['owner','hr_admin']));

-- Audit rows are intentionally not writable directly by browser clients.
drop policy if exists audit_select_admin on public.audit_logs;
create policy audit_select_admin on public.audit_logs
for select to authenticated
using (public.has_org_role(organization_id, array['owner','hr_admin']));

-- Membership creation/role changes and audit writes must be performed by a
-- trusted, server-side onboarding/admin workflow after authorization checks.
-- Never expose a Supabase service-role key in the frontend.
