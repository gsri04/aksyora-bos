# AKSYORA Business Module Engine

## Purpose
The module engine provides one consistent catalogue for AKSYORA capabilities. A workspace can activate modules independently while sharing identity, membership, authorization and audit foundations.

## Initial catalogue
People & HR, Finance & Accounting, CRM & Sales, Business Operations, Business Intelligence, Project Management, Workflow Automation, Governance & Compliance, Trust & Safety, and Mapping & Field Operations.

## Data model
- `module_catalog`: global definitions and stable module keys.
- `workspace_modules`: per-workspace activation state and settings.
- Module-owned business tables must include `workspace_id`.
- Composite foreign keys should be used wherever a child record references another workspace-owned record.
- Server authorization must verify both active workspace membership and module activation before reading or changing module data.

## Security rules
1. Never trust a workspace ID supplied by the browser without checking membership.
2. Never use UI visibility as authorization.
3. Check permissions on every API request.
4. Scope every module query by the authorized workspace.
5. Write audit events for module activation, suspension, settings changes and sensitive exports.
6. Use PostgreSQL row-level security as an additional defence after connection-pool tenant context is implemented and tested.

## Delivery status
The SQL schema and read-only in-process catalogue are foundations. Workspace-aware persistence, permission middleware, module activation endpoints and database integration remain implementation work. No module should be described as production-ready until integration and security tests pass.
