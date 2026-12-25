export const moduleCatalog = Object.freeze([
  { key: 'people_hr', name: 'People & HR', category: 'People', description: 'Employee records, recruitment, attendance, leave and payroll preparation.', core: true },
  { key: 'finance', name: 'Finance & Accounting', category: 'Finance', description: 'Financial operations, accounting workflows and cash visibility.', core: true },
  { key: 'crm_sales', name: 'CRM & Sales', category: 'Growth', description: 'Leads, customer relationships, quotations and sales pipeline.', core: false },
  { key: 'operations', name: 'Business Operations', category: 'Operations', description: 'Processes, service delivery, assets and operational controls.', core: true },
  { key: 'business_intelligence', name: 'Business Intelligence', category: 'Intelligence', description: 'Connected reporting, metrics, trends and business insights.', core: true },
  { key: 'projects', name: 'Project Management', category: 'Work', description: 'Projects, tasks, milestones, resources and delivery tracking.', core: false },
  { key: 'automation', name: 'Workflow Automation', category: 'Automation', description: 'Rules, triggers, approvals and cross-module workflows.', core: false },
  { key: 'governance', name: 'Governance & Compliance', category: 'Governance', description: 'Policies, obligations, evidence, audits and risk registers.', core: false },
  { key: 'trust_safety', name: 'Trust & Safety', category: 'Governance', description: 'Moderation queues, review decisions, appeals and audit trails.', core: false },
  { key: 'mapping', name: 'Mapping & Field Operations', category: 'Operations', description: 'Locations, routes, field teams and service areas.', core: false }
]);

export function listModules() {
  return moduleCatalog.map((module) => ({ ...module }));
}
