# AKSYORA API foundation

A small Express API foundation with secure HTTP headers, restricted CORS, JSON size limits, a health endpoint and consistent error responses.

## Run

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

The health check is available at `/api/health` on port 4000.

## Security notes

- Never commit `.env` or real credentials.
- CORS is restricted to the configured web origin.
- Helmet sets security-related HTTP headers.
- Request JSON is limited to 20 KB.
- Authentication is intentionally not enabled until the database, account lifecycle, email verification, session revocation and secret-management design are implemented and tested.
