-- Employee lifecycle and exit history. Preserve employee and related records.
BEGIN;
ALTER TABLE hr_employees
  ADD COLUMN IF NOT EXISTS exit_date DATE,
  ADD COLUMN IF NOT EXISTS exit_type TEXT,
  ADD COLUMN IF NOT EXISTS exit_reason TEXT,
  ADD COLUMN IF NOT EXISTS exit_recorded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS exit_recorded_by_membership_id UUID;
UPDATE hr_employees
SET exit_date = COALESCE(exit_date, CURRENT_DATE),
    exit_type = COALESCE(exit_type, 'other')
WHERE employment_status = 'inactive';

ALTER TABLE hr_employees
  DROP CONSTRAINT IF EXISTS hr_employees_exit_type_check;
ALTER TABLE hr_employees
  ADD CONSTRAINT hr_employees_exit_type_check
  CHECK (exit_type IS NULL OR exit_type IN ('resignation','termination','retirement','contract_end','other'));
ALTER TABLE hr_employees
  DROP CONSTRAINT IF EXISTS hr_employees_exit_fields_check;
ALTER TABLE hr_employees
  ADD CONSTRAINT hr_employees_exit_fields_check
  CHECK (
    (employment_status <> 'inactive' AND exit_date IS NULL AND exit_type IS NULL)
    OR
    (employment_status = 'inactive' AND exit_date IS NOT NULL AND exit_type IS NOT NULL)
  );
ALTER TABLE hr_employees
  ADD CONSTRAINT hr_employees_exit_recorder_fk
  FOREIGN KEY (workspace_id, exit_recorded_by_membership_id)
  REFERENCES workspace_memberships(workspace_id, id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS hr_employees_workspace_exit_date_idx
  ON hr_employees(workspace_id, exit_date DESC) WHERE exit_date IS NOT NULL;
COMMIT;
