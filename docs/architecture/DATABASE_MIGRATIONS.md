# Database migration guide

## Requirements
- PostgreSQL 15 or later.
- A dedicated application database and least-privilege database role.
- Store connection strings in environment secrets, never in Git.

## Apply order
Run these files once, in numeric order, using a trusted PostgreSQL client:

1. `database/001_core_foundation.sql`
2. `database/002_module_engine.sql`

Example from a secure terminal after setting the connection string:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/001_core_foundation.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/002_module_engine.sql
```

Do not run migrations against production until they have been reviewed and tested against a disposable database backup. Back up the database first.

## Current implementation boundary
These migrations establish core tables and the module registry. The API currently serves a read-only in-process module catalogue. Database connection pooling, migration tracking, registration/login, invitation acceptance, workspace selection, tenant-scoped repositories, row-level security and end-to-end tests are not yet implemented. The permission policy helper is fail-closed but is not a substitute for authenticated middleware or database membership validation.
