-- AKSYORA People Operations foundation: attendance, leave, payroll preparation and recruitment.
-- PostgreSQL 15+. Apply after 004_auth_sessions.sql.
BEGIN;

CREATE TABLE IF NOT EXISTS hr_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL,
  employee_id UUID NOT NULL,
  attendance_date DATE NOT NULL,
  check_in_at TIMESTAMPTZ,
  check_out_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'present'
    CHECK (status IN ('present','absent','half_day','holiday','weekly_off','on_leave')),
  notes TEXT,
  recorded_by_membership_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, employee_id, attendance_date),
  FOREIGN KEY (workspace_id, employee_id)
    REFERENCES hr_employees(workspace_id, id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, recorded_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT,
  CHECK (check_out_at IS NULL OR check_in_at IS NULL OR check_out_at >= check_in_at)
);
CREATE INDEX IF NOT EXISTS hr_attendance_workspace_date_idx
  ON hr_attendance(workspace_id, attendance_date DESC);

CREATE TABLE IF NOT EXISTS hr_leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL,
  employee_id UUID NOT NULL,
  leave_type TEXT NOT NULL CHECK (leave_type IN ('annual','sick','casual','unpaid','other')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','cancelled')),
  reviewed_by_membership_id UUID,
  reviewed_at TIMESTAMPTZ,
  review_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  FOREIGN KEY (workspace_id, employee_id)
    REFERENCES hr_employees(workspace_id, id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, reviewed_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT,
  CHECK (end_date >= start_date)
);
CREATE INDEX IF NOT EXISTS hr_leave_workspace_status_idx
  ON hr_leave_requests(workspace_id, status, start_date);

CREATE TABLE IF NOT EXISTS hr_payroll_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','review','approved','paid','cancelled')),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  notes TEXT,
  created_by_membership_id UUID NOT NULL,
  approved_by_membership_id UUID,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, period_start, period_end),
  FOREIGN KEY (workspace_id, created_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (workspace_id, approved_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT,
  CHECK (period_end >= period_start)
);

CREATE TABLE IF NOT EXISTS hr_payroll_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL,
  payroll_period_id UUID NOT NULL,
  employee_id UUID NOT NULL,
  gross_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (gross_amount >= 0),
  deductions_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (deductions_amount >= 0),
  net_amount NUMERIC(14,2) GENERATED ALWAYS AS (gross_amount - deductions_amount) STORED,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, payroll_period_id, employee_id),
  FOREIGN KEY (workspace_id, payroll_period_id)
    REFERENCES hr_payroll_periods(workspace_id, id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, employee_id)
    REFERENCES hr_employees(workspace_id, id) ON DELETE RESTRICT,
  CHECK (deductions_amount <= gross_amount)
);

CREATE TABLE IF NOT EXISTS hr_requisitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  requisition_code TEXT NOT NULL,
  job_title TEXT NOT NULL,
  department_id UUID,
  openings INTEGER NOT NULL DEFAULT 1 CHECK (openings BETWEEN 1 AND 500),
  employment_type TEXT NOT NULL DEFAULT 'full_time'
    CHECK (employment_type IN ('full_time','part_time','contract','intern','temporary')),
  location TEXT,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','open','on_hold','closed','cancelled')),
  created_by_membership_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, requisition_code),
  FOREIGN KEY (workspace_id, department_id)
    REFERENCES hr_departments(workspace_id, id) ON DELETE SET NULL (department_id),
  FOREIGN KEY (workspace_id, created_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS hr_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL,
  requisition_id UUID NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  stage TEXT NOT NULL DEFAULT 'applied'
    CHECK (stage IN ('applied','screening','interview','offer','hired','rejected','withdrawn')),
  source TEXT,
  notes TEXT,
  created_by_membership_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, id),
  FOREIGN KEY (workspace_id, requisition_id)
    REFERENCES hr_requisitions(workspace_id, id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, created_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS hr_candidates_workspace_stage_idx
  ON hr_candidates(workspace_id, stage, created_at DESC);

COMMIT;
