# Frontend API connection

The Vite development server proxies requests beginning with `/api` to `http://127.0.0.1:4000`. The browser uses same-origin relative API paths, so the private Codespaces API port does not need to be made public and browser CORS configuration is not needed for local development.

People & HR preview mode continues to show clearly-labelled sample records when no session is present. The Connect workspace panel supports account registration and login. Once authenticated, the directory and department list load from the workspace-scoped API. New employee records are posted to the API and saved in PostgreSQL. The bearer session token is kept in sessionStorage and cleared on sign-out.

Database setup is still required before registration or live HR data can work. Configure `backend/.env` with a private PostgreSQL `DATABASE_URL`, install backend dependencies, and apply migrations as described in `AUTH_AND_PEOPLE_HR_API.md`. Do not put database credentials in frontend environment variables or commit them.
