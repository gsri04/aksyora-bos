# AKSYORA Multi-Business Workspace Architecture

## Purpose
One AKSYORA user account can belong to multiple independent business workspaces. Each workspace owns its membership, roles, invitations and business-data boundary.

## Core model
- User: global identity record from migration 001.
- Workspace: a business or organisational environment.
- Membership: connects a user to a workspace and records membership status.
- Role: workspace-scoped role such as Owner, Admin, Manager or Employee.
- Permission: an explicit action capability, grouped by module.
- Membership role: assigns one or more workspace roles to a member.
- Invitation: a time-limited invitation represented by a stored token hash.

A user may belong to many workspaces. A role belongs to exactly one workspace. Composite foreign keys prevent a role from one workspace being assigned to a member of another workspace.

## Workspace creation flow
1. Authenticated user submits a workspace name and requested slug.
2. API validates and normalizes the slug, checks uniqueness and creates the workspace.
3. API creates an active membership for the creator.
4. API creates baseline system roles for that workspace: Owner, Admin, Manager and Employee.
5. API assigns the Owner role to the creator.
6. API writes a workspace-created audit event.
7. API returns the workspace and the user's available workspace list.

Steps 2-6 must execute in one database transaction. Role names are workspace-local, not global.

## Invitation flow
1. A member with the members.invite permission requests an invitation.
2. API normalizes the email, generates a cryptographically random one-time token and stores only its hash.
3. API sends the raw token through a verified delivery channel. Never log or store the raw token.
4. Invitee opens the invitation; API checks hash, workspace, expiry and revocation state.
5. After identity verification, API creates or reuses the user and creates the workspace membership.
6. API assigns only the role approved by an authorized inviter and consumes the invitation.

Invitation acceptance must be atomic and must not allow the invitee to select or elevate their own role.

## Request authorization flow
For every workspace-scoped API request:
1. Validate the access credential and load the active user.
2. Resolve the requested workspace identifier from the route or selected workspace context.
3. Confirm the workspace is active.
4. Confirm the user has an active membership in that workspace.
5. Load effective permissions from that membership's roles.
6. Check the exact permission required by the operation.
7. Query or mutate data scoped to that workspace only.
8. Record sensitive administrative actions in the audit log.

The client must never be trusted to provide its own role, permission list or ownership claim. Hiding a button in the UI is not authorization.

## Data isolation rules
- Every business-domain table must include a non-null workspace_id foreign key.
- Tenant-owned unique constraints should include workspace_id where uniqueness is tenant-specific.
- Every read, update and delete query must scope by the authorized workspace ID.
- Never accept a workspace ID from the client without checking membership and permission on the server.
- Use PostgreSQL Row Level Security as a second defensive layer after transaction-scoped workspace context is implemented and tested.
- Cross-workspace reporting must use explicit, separately authorized aggregation.

## Baseline roles
| Role | Intended responsibility |
| --- | --- |
| Owner | Full workspace control, ownership and billing administration |
| Admin | Manage workspace settings, people and enabled modules |
| Manager | Manage permitted teams and operational work |
| Employee | Access assigned self-service and work functions |

These are starting role templates. Permission grants must be explicit and can be customized per workspace. Sensitive actions such as changing ownership, exporting sensitive data or managing security settings should require additional checks and audit records.

## Current implementation status
Migration 002 defines workspace, membership, role, permission, membership-role and invitation tables. It includes baseline permission keys and database constraints to prevent cross-workspace role assignment.

The API flows described here are design requirements, not implemented endpoints. Workspace creation, invitations, role seeding, permission evaluation, tenant-scoped business tables and Row Level Security still need implementation and tests. Apply migrations only in a configured PostgreSQL environment after review.
