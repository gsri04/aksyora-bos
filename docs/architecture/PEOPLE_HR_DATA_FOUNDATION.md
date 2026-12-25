# People & HR data foundation

This migration adds workspace-scoped department and employee records.

## Apply order

1. `001_core_foundation.sql`
2. `002_module_engine.sql`
3. `003_people_hr.sql`

PostgreSQL 15+ is required. The migration has **not** been applied automatically by this commit. Apply it through the deployment migration runner after configuring a database and reviewing the SQL.

## Data model

- `hr_departments`: department names and active/inactive state scoped to a workspace.
- `hr_employees`: employee number, name, work email, job title, department, employment type/status and joining date.
- Composite foreign keys prevent an employee from referencing a department or creator membership in another workspace.
- Unique constraints are workspace-scoped, so different businesses can use the same employee number or department name.

## Security requirements before API integration

- Derive the workspace from the authenticated session and verified membership. Never trust a client-supplied workspace ID by itself.
- Check role permissions on every read and write.
- Scope every employee and department query by the authorised workspace.
- Do not expose personal records in logs or error messages.
- Add audit events for create, update, status changes and access to sensitive employee fields.
- The current React People & HR screen still uses sample browser state. It is not connected to this schema yet.
