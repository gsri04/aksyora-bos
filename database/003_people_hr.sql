-- AKSYORA People & HR foundation
-- PostgreSQL 15+. Apply after 001_core_foundation.sql and 002_module_engine.sql.
-- Tenant isolation is enforced by workspace-scoped keys and membership references.
BEGIN;

CREATE TABLE IF NOT EXISTS hr_departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, name),
  UNIQUE (workspace_id, code)
);

CREATE TABLE IF NOT EXISTS hr_employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  employee_number TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  work_email TEXT,
  job_title TEXT NOT NULL,
  department_id UUID,
  employment_type TEXT NOT NULL DEFAULT 'full_time'
    CHECK (employment_type IN ('full_time','part_time','contract','intern','temporary')),
  employment_status TEXT NOT NULL DEFAULT 'probation'
    CHECK (employment_status IN ('active','probation','on_leave','notice_period','inactive')),
  date_of_joining DATE,
  created_by_membership_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, employee_number),
  UNIQUE (workspace_id, work_email),
  FOREIGN KEY (workspace_id, department_id)
    REFERENCES hr_departments(workspace_id, id) ON DELETE SET NULL (department_id),
  FOREIGN KEY (workspace_id, created_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS hr_employees_workspace_status_idx
  ON hr_employees(workspace_id, employment_status);
CREATE INDEX IF NOT EXISTS hr_employees_workspace_department_idx
  ON hr_employees(workspace_id, department_id);
CREATE INDEX IF NOT EXISTS hr_employees_workspace_name_idx
  ON hr_employees(workspace_id, last_name, first_name);

COMMIT;
