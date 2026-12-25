-- AKSYORA module engine
-- Modules are catalogued centrally and activated per workspace.
BEGIN;

CREATE TABLE IF NOT EXISTS module_catalog (
  module_key TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  is_core BOOLEAN NOT NULL DEFAULT false,
  is_available BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS workspace_modules (
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL REFERENCES module_catalog(module_key) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'enabled' CHECK (status IN ('enabled','disabled','suspended')),
  enabled_by_membership_id UUID,
  enabled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  PRIMARY KEY (workspace_id, module_key),
  FOREIGN KEY (workspace_id, enabled_by_membership_id)
    REFERENCES workspace_memberships(workspace_id, id) ON DELETE SET NULL
);

INSERT INTO module_catalog (module_key, display_name, description, category, is_core, sort_order)
VALUES
 ('people_hr','People & HR','Employee records, recruitment, attendance, leave and payroll preparation.','People',true,10),
 ('finance','Finance & Accounting','Financial operations, accounting workflows and cash visibility.','Finance',true,20),
 ('crm_sales','CRM & Sales','Leads, customer relationships, quotations and sales pipeline.','Growth',false,30),
 ('operations','Business Operations','Processes, service delivery, assets and operational controls.','Operations',true,40),
 ('business_intelligence','Business Intelligence','Connected reporting, metrics, trends and business insights.','Intelligence',true,50),
 ('projects','Project Management','Projects, tasks, milestones, resources and delivery tracking.','Work',false,60),
 ('automation','Workflow Automation','Rules, triggers, approvals and cross-module workflows.','Automation',false,70),
 ('governance','Governance & Compliance','Policies, obligations, evidence, audits and risk registers.','Governance',false,80),
 ('trust_safety','Trust & Safety','Moderation queues, review decisions, appeals and audit trails.','Governance',false,90),
 ('mapping','Mapping & Field Operations','Locations, routes, field teams and service areas.','Operations',false,100)
ON CONFLICT (module_key) DO UPDATE SET
 display_name = EXCLUDED.display_name,
 description = EXCLUDED.description,
 category = EXCLUDED.category,
 is_core = EXCLUDED.is_core,
 sort_order = EXCLUDED.sort_order;

CREATE INDEX IF NOT EXISTS workspace_modules_status_idx ON workspace_modules(workspace_id, status);

COMMIT;
