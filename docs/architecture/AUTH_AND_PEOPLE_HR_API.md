# Authentication and People & HR API

## Authentication

- `POST /api/auth/register` creates a user, an owner workspace membership and an opaque server-side session.
- `POST /api/auth/login` validates credentials and issues a session.
- `GET /api/auth/me` returns the current user and active workspace membership.
- `POST /api/auth/logout` revokes the current session.
- Protected routes require `Authorization: Bearer <session-token>`.

Passwords are stored using Node.js scrypt with a unique random salt. Session tokens are generated with a cryptographically secure random generator; only SHA-256 token hashes are stored in PostgreSQL. Sessions expire after seven days. Authentication endpoints are rate-limited.

## People & HR

All routes require a valid session and active workspace membership.

- `GET /api/hr/employees?search=` lists up to 200 employees in the authenticated workspace.
- `POST /api/hr/employees` creates an employee. Owner/admin permission required.
- `GET /api/hr/departments` lists departments in the authenticated workspace.
- `POST /api/hr/departments` creates a department. Owner/admin permission required.

Every employee/department query is scoped by the workspace resolved from the server-side session. Client-supplied workspace IDs and roles are not used for authorization. Create operations write audit events.

## Setup and important limits

1. Configure a private PostgreSQL 15+ database using `backend/.env` and `DATABASE_URL`.
2. Install backend packages: `npm install --prefix backend`.
3. Apply migrations: `npm run migrate --prefix backend`.
4. Start the API: `npm run dev --prefix backend`.

The API and database migration have not been run against a configured database as part of these repository commits. The current React People & HR screen remains sample-data UI and has not yet been connected to these endpoints. Before production, add email verification, password reset, multi-workspace selection, stronger account recovery controls, operational monitoring, and security review. Do not use real employee personal data until the database is configured and access controls are tested.
