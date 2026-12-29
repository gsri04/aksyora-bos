# AKSYORA Authentication & Onboarding Flow

**Status: implementation plan only.** The repository does not yet contain live authentication or an onboarding interface. This document defines the safe sequence for adding them.

## Account lifecycle

### 1. Sign in
- Use Supabase Auth with email/password or a supported passwordless method.
- Let Supabase handle password storage and recovery.
- Show clear loading, invalid-credentials, expired-session, and network-error states.
- Never store passwords or access tokens in localStorage manually.

### 2. First-time organization setup
- A new user creates an organization through a trusted server-side onboarding function.
- The server creates the organization and assigns the creator the `owner` membership.
- The client cannot submit an arbitrary role or claim ownership of an existing organization.
- Organization creation and owner membership assignment must succeed or fail as one transaction.

### 3. Invite a teammate
- Only an active Owner can invite users initially.
- The invitation is created and sent by a trusted server-side function using the Auth Admin API.
- The invited user's role is selected from an allowlist: `hr_admin`, `manager`, or `employee`.
- The invitee must accept the invitation before membership becomes active.
- Do not expose the Supabase service-role key to the browser.

### 4. Link an employee profile
- An Owner or HR Admin links the authenticated user to an employee record through a trusted server-side operation.
- The operation verifies that the employee belongs to the same organization.
- The client must not be allowed to change its own `role`, `organization_id`, or `employee_id`.

### 5. Workspace selection
- After sign-in, fetch active memberships for the authenticated user.
- If there is one organization, open it.
- If there are multiple organizations, show a workspace chooser.
- All data requests are authorized against the authenticated membership on the server/database.

## Required frontend screens

1. Sign in
2. Create organization
3. Accept invitation
4. Workspace chooser
5. Account and session menu
6. Access denied / invitation expired / session expired states

## Backend operations to implement

- `create_organization_for_current_user(name)`: authenticated user only; creates organization and owner membership atomically.
- `create_invitation(organization_id, email, role)`: owner only; creates a pending invitation and invokes a trusted server-side email flow.
- `accept_invitation(token)`: validates a one-time, expiring invitation and binds it to the authenticated user.
- `link_employee(membership_id, employee_id)`: owner/HR Admin only; validates organization match and prevents duplicate links.
- `deactivate_membership(membership_id)`: owner only; prevents accidental removal of the final active owner.

These operations need input validation, rate limiting where relevant, audit events, and tests. Invitation tokens must be random, one-time, stored hashed, and expire. Email addresses should be normalized before matching.

## Release gates

Do not call authentication or onboarding production-ready until:
- Sign-up, sign-in, sign-out, password recovery, and session expiry are tested.
- A user cannot assign themselves an elevated role.
- A user cannot join an organization without a valid invitation or authorized creation flow.
- Cross-organization access tests pass for every tenant-owned table.
- The final active Owner cannot be accidentally removed.
- Service-role credentials exist only in server-side secret storage.
- Errors do not reveal whether an unrelated user's email is registered.

## Manual security test matrix

| Test | Expected result |
|---|---|
| Unauthenticated user queries employee rows | Denied |
| Employee A queries Employee B in same organization | Denied |
| Employee in Org A queries Org B | Denied |
| Manager queries an assigned direct report | Allowed |
| Manager queries an unrelated employee | Denied |
| HR Admin queries employees in their organization | Allowed |
| HR Admin queries another organization | Denied |
| Employee attempts to change own role | Denied |
| Employee attempts to change own organization link | Denied |
| Expired or reused invitation token | Denied |
| Non-owner attempts to invite a new user | Denied |
| Attempt to deactivate the last active Owner | Denied |

## Next implementation dependency

Before live auth can be connected, create a Supabase project and configure its URL and publishable/anon key as frontend environment variables in the hosting environment. Keep all service-role secrets server-side. Never paste secrets into chat or commit them to GitHub.
