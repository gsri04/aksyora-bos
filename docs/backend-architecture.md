# AKSYORA Backend Architecture (Design Specification)

**Status:** Design only. No backend, authentication, database, or tenant isolation is implemented by this document.

## 1. First production milestone

Deliver one secure, end-to-end People & HR workflow before expanding the platform:
1. A user signs in.
2. The server identifies the user's organization and membership.
3. The user can view only employees belonging to that organization and permitted by their role.
4. An authorized HR user creates or updates an employee record.
5. A manager submits a leave request and an authorized approver makes a decision.
6. Every sensitive change is recorded in an audit log.

## 2. Core data model

Use generated UUID primary keys, UTC timestamps, explicit foreign keys, and database constraints.

| Table | Key fields | Purpose |
|---|---|---|
| organizations | id, name, status, created_at | One customer/business tenant |
| users | id, email, auth_subject, status | Authenticated account identity |
| memberships | id, organization_id, user_id, role, status | Connects users to organizations |
| employees | id, organization_id, employee_code, full_name, work_email, department, manager_id, status | Organization-owned employee records |
| attendance_entries | id, organization_id, employee_id, work_date, status, recorded_by, created_at | Date-specific attendance |
| leave_requests | id, organization_id, employee_id, leave_type, start_date, end_date, reason, status, approver_user_id, decided_at | Leave workflow |
| audit_logs | id, organization_id, actor_user_id, entity_type, entity_id, action, created_at | Traceable record of sensitive actions |

Important constraints:
- Every tenant-owned record carries organization_id.
- Employee codes are unique within an organization, not globally.
- Attendance is unique per employee and work_date unless a future shift model explicitly supports multiple entries.
- Leave dates must be valid and the end date cannot precede the start date.
- Referential integrity prevents records from pointing across organizations.

## 3. Initial roles

- **Owner:** organization settings and membership administration.
- **HR Admin:** employee records, attendance, leave administration.
- **Manager:** view permitted direct reports and decide assigned leave requests.
- **Employee:** view their own profile, attendance, and leave requests.

Authorization must be enforced by the server/database for every request. Hiding a button in the frontend is not access control.

## 4. Security requirements before real employee data

- Use a managed authentication provider; never build password storage casually.
- Enforce tenant isolation in database policies and server-side authorization.
- Deny access by default and validate every input on the server.
- Keep service-role keys and other secrets out of source code, browser bundles, chat, and Git history.
- Use HTTPS, secure session handling, backups, audit logging, and a documented retention/deletion policy.
- Minimize collected personal data. Do not store bank, identity, health, or payroll details until a reviewed, justified workflow and stronger controls exist.
- Test cross-tenant access, role boundaries, invalid inputs, and approval permissions before launch.

## 5. API boundary (proposed)

- `GET /api/employees`
- `POST /api/employees`
- `PATCH /api/employees/:id`
- `GET /api/attendance?date=YYYY-MM-DD`
- `PUT /api/attendance/:employeeId/:date`
- `GET /api/leave-requests`
- `POST /api/leave-requests`
- `POST /api/leave-requests/:id/decision`

The server derives organization membership from the authenticated session. Clients must not be trusted to choose an arbitrary organization_id.

## 6. Build sequence

1. Select and configure the backend provider in an account owned by the project owner.
2. Create schema, constraints, and tenant-isolation policies.
3. Add authentication and membership/role checks.
4. Replace browser localStorage demo records with authenticated API calls.
5. Add automated authorization and workflow tests.
6. Only then consider a limited pilot with synthetic or consented test data.

## 7. Current limitations

The existing frontend's localStorage is browser-local demo persistence, not a secure shared database. It is not suitable for real employee records, payroll, or production use. This specification does not itself implement any backend functionality.
