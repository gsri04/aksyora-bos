-- Workspace-configurable leave policies. Leave usage is derived from approved requests.
BEGIN;
CREATE TABLE IF NOT EXISTS hr_leave_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL CHECK (leave_type IN ('annual','sick','casual','unpaid','other')),
  annual_entitlement NUMERIC(7,2) NOT NULL DEFAULT 0 CHECK (annual_entitlement BETWEEN 0 AND 366),
  carry_forward_limit NUMERIC(7,2) NOT NULL DEFAULT 0 CHECK (carry_forward_limit BETWEEN 0 AND 366),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by_membership_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, leave_type),
  FOREIGN KEY (workspace_id, updated_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS hr_leave_policies_workspace_idx ON hr_leave_policies(workspace_id);
COMMIT;
