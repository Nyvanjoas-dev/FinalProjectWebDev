# EMFBAI API

Express API for the EMFBAI marketplace. It uses PostgreSQL through Prisma, JWT authentication, bcrypt password hashing, Zod validation, Helmet, CORS and rate limiting.

## Local setup

1. Start PostgreSQL with Docker:

   ```bash
   docker compose up -d
   ```

2. Copy `.env.example` to `.env` and adjust the values.

3. Install dependencies, migrate and seed:

   ```bash
   npm ci
   npm run build
   npm run prisma:deploy
   npm run seed
   ```

4. Start the API:

   ```bash
   npm run dev
   ```

The API runs on `http://localhost:4000` and its health check is `GET /api/health`.

## Scripts

- `npm run build` generates the Prisma client.
- `npm test` runs Vitest and Supertest against PostgreSQL.
- `npm run prisma:migrate` creates a development migration.
- `npm run prisma:deploy` applies committed migrations.
- `npm run seed` replaces local data with the shared test data. It is blocked in production unless `ALLOW_DESTRUCTIVE_SEED=true`.
- `npm run admin:create` creates an administrator from `ADMIN_EMAIL`, `ADMIN_FIRST_NAME` and `ADMIN_PASSWORD`, and ensures the five default categories exist.
- `npm run smoke` checks a running API (`API_URL=...`) with read-only requests; set `SMOKE_EMAIL` and `SMOKE_PASSWORD` to also verify login.

## Password reset emails

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM`. `APP_URL` must be the public HTTPS frontend URL in production. Reset links expire after 30 minutes and can be used once.

Without SMTP configuration, development mode prints the reset link to the server console. Production requires SMTP.

## Main routes

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- `GET /api/items`, `GET /api/items/:id`, `GET /api/categories`
- `GET/POST /api/conversations`, `POST /api/conversations/:id/messages`
- `POST /api/offers`, `POST /api/offers/:id/respond`
- `POST /api/transactions/:id/complete`, `POST /api/transactions/:id/dispute`
- `POST /api/reviews`, `GET /api/users/:userId`, `GET /api/users/:userId/reviews`
- Seller item, seller application, report and support routes under `/api/seller*`, `/api/seller-applications`, `/api/reports` and `/api/support`
- Administration routes under `/api/admin`

`PATCH /api/seller/items/:id` currently expects the complete item payload used by `POST /api/seller/items`.

All responses use `{ "ok": true, "data": ... }` or `{ "ok": false, "error": ... }`.

## Deployment

The repository includes `render.yaml` for a Render web service and PostgreSQL database. Set `CLIENT_URL`, the HTTPS `APP_URL` and the SMTP variables before the first production deployment. Create the first administrator with `npm run admin:create` from the Render shell. The test seed is intended for local use and is not run automatically in production.
