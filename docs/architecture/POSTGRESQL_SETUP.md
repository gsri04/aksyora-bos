# PostgreSQL setup

AKSYORA's backend now includes a PostgreSQL connection pool and an ordered migration runner.

## Configure

1. Create a PostgreSQL 15+ database using a trusted provider.
2. Copy `backend/.env.example` to `backend/.env`.
3. Set `DATABASE_URL` to the database connection string. Keep the real URL private and never commit `.env`.
4. From the repository root, install backend dependencies with `npm install --prefix backend`.

## Apply migrations

Run:

```bash
npm run migrate --prefix backend
```

The runner applies numbered SQL files in `database/` order and records successful files in `schema_migrations`. It skips migrations already recorded. Review migrations and take a database backup before applying them to a production database.

## Current boundary

This commit adds database connectivity and migration execution only. It does not create a database provider, configure credentials, apply migrations, or connect the People & HR UI to employee endpoints. Employee APIs must wait until authenticated sessions, workspace membership checks and role authorization are enforced on every request. Do not expose employee data through unauthenticated routes.
