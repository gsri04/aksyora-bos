-- AKSYORA security hardening migration
-- Adds a verified user-to-employee link and narrows self-service visibility.
-- Review and test in a non-production Supabase project before applying to production.

alter table public.memberships
  add column if not exists employee_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'memberships_employee_same_org_fk'
      and conrelid = 'public.memberships'::regclass
  ) then
    alter table public.memberships
      add constraint memberships_employee_same_org_fk
      foreign key (organization_id, employee_id)
      references public.employees(organization_id, id);
  end if;
end $$;

create unique index if not exists memberships_one_user_per_employee_per_org
  on public.memberships(organization_id, employee_id)
  where employee_id is not null;

-- Helper checks whether the signed-in user is a manager of the employee's
-- assigned manager. Membership-to-employee links are populated by trusted
-- onboarding/admin logic, never by an unrestricted browser form.
create or replace function public.is_manager_of_employee(target_org uuid, target_employee uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    join public.employees e
      on e.organization_id = m.organization_id
     and e.manager_id = m.employee_id
    where m.organization_id = target_org
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = 'manager'
      and e.id = target_employee
  );
$$;

revoke all on function public.is_manager_of_employee(uuid, uuid) from public;
grant execute on function public.is_manager_of_employee(uuid, uuid) to authenticated;

-- Replace broad employee visibility with least-privilege row access.
drop policy if exists employees_select_member on public.employees;
create policy employees_select_scoped on public.employees
for select to authenticated
using (
  public.has_org_role(organization_id, array['owner','hr_admin'])
  or exists (
    select 1 from public.memberships m
    where m.organization_id = employees.organization_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = 'employee'
      and m.employee_id = employees.id
  )
  or exists (
    select 1 from public.memberships m
    where m.organization_id = employees.organization_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = 'manager'
      and m.employee_id = employees.manager_id
  )
);

-- Attendance is visible to HR/owners, the employee concerned, and their manager.
drop policy if exists attendance_select_member on public.attendance_entries;
create policy attendance_select_scoped on public.attendance_entries
for select to authenticated
using (
  public.has_org_role(organization_id, array['owner','hr_admin'])
  or exists (
    select 1 from public.memberships m
    where m.organization_id = attendance_entries.organization_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.employee_id = attendance_entries.employee_id
  )
  or public.is_manager_of_employee(organization_id, employee_id)
);

-- Leave requests follow the same visibility boundary.
drop policy if exists leave_select_member on public.leave_requests;
create policy leave_select_scoped on public.leave_requests
for select to authenticated
using (
  public.has_org_role(organization_id, array['owner','hr_admin'])
  or exists (
    select 1 from public.memberships m
    where m.organization_id = leave_requests.organization_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.employee_id = leave_requests.employee_id
  )
  or public.is_manager_of_employee(organization_id, employee_id)
);

-- Employees may submit only for their linked employee record.
-- HR/owners may submit on behalf of an employee through an authorized workflow.
drop policy if exists leave_create_member on public.leave_requests;
create policy leave_create_scoped on public.leave_requests
for insert to authenticated
with check (
  public.has_org_role(organization_id, array['owner','hr_admin'])
  or exists (
    select 1 from public.memberships m
    where m.organization_id = leave_requests.organization_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.employee_id = leave_requests.employee_id
  )
);

-- Only HR/owners or the employee's assigned manager may decide a request.
drop policy if exists leave_decide_hr on public.leave_requests;
create policy leave_decide_scoped on public.leave_requests
for update to authenticated
using (
  public.has_org_role(organization_id, array['owner','hr_admin'])
  or public.is_manager_of_employee(organization_id, employee_id)
)
with check (
  public.has_org_role(organization_id, array['owner','hr_admin'])
  or public.is_manager_of_employee(organization_id, employee_id)
);

-- IMPORTANT: membership employee_id links and membership role changes must
-- be provisioned by a trusted server-side workflow. This migration does not
-- create that workflow, authentication UI, or automated security tests.
