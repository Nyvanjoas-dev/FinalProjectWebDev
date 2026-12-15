# EMFBAI API

Express API for the EMFBAI marketplace. It uses PostgreSQL through Prisma, JWT authentication, bcrypt password hashing, Zod validation, Helmet, CORS and rate limiting.

The backend keeps six models: `User`, `SellerApplication`, `Item`, `Conversation`, `Message` and `Offer`.

## Local setup

1. Start PostgreSQL with Docker:

   ```bash
   docker compose up -d
   ```

2. Copy `.env.example` to `.env` and adjust the values.

3. Install dependencies, generate the Prisma client, migrate and seed:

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
- `npm test` runs Vitest and Supertest against the isolated `emfbai_test` database. Override it with `TEST_DATABASE_URL` if needed.
- `npm run prisma:migrate` creates a development migration.
- `npm run prisma:deploy` applies committed migrations.
- `npm run seed` replaces local data with the shared frontend seed data. It is blocked in production unless `ALLOW_DESTRUCTIVE_SEED=true`.
- `npm run admin:create` creates an administrator from `ADMIN_EMAIL`, `ADMIN_FIRST_NAME` and `ADMIN_PASSWORD`. Running it again for the same administrator is safe.
- `npm run smoke` checks a running API (`API_URL=...`) with read-only requests; set `SMOKE_EMAIL` and `SMOKE_PASSWORD` to also verify login.

## Authentication and moderation

JWTs contain only the user id (`sub`). The user, role and `disabled` flag are read from PostgreSQL on every authenticated request. Disabling an account therefore invalidates access immediately, including access with an older JWT.

Public item lists, item details and new offers require `status = ACTIVE` and `adminDisabled = false`. Administrators can see every item. A seller can make an `UNAVAILABLE` item active again unless an administrator has disabled it. Only an administrator can clear `adminDisabled`.

Accepting an offer is atomic: the item row is locked, the item is checked, the offer changes from `PENDING` to `ACCEPTED`, the item becomes `SOLD`, and all other pending offers for that item are rejected. A partial unique index allows only one pending offer per conversation.

## Static categories

Categories are code constants in `src/data/categories.js`, not database rows:

- `cat-literature`
- `cat-technology`
- `cat-services`
- `cat-furniture`
- `cat-others`

`categoryId` is validated against this list. There is no categories endpoint.

## API routes

Exactly 24 routes are exposed:

1. `GET /api/health`
2. `POST /api/auth/register`
3. `POST /api/auth/login`
4. `GET /api/auth/me`
5. `GET /api/items`
6. `GET /api/items/:id`
7. `GET /api/conversations`
8. `POST /api/conversations`
9. `GET /api/conversations/:id` (also marks incoming messages as read)
10. `POST /api/conversations/:id/messages`
11. `POST /api/offers`
12. `POST /api/offers/:id/respond`
13. `GET /api/seller/items`
14. `POST /api/seller/items`
15. `PATCH /api/seller/items/:id`
16. `PATCH /api/seller/items/:id/status`
17. `GET /api/seller-application/me`
18. `POST /api/seller-applications`
19. `GET /api/admin/users`
20. `PATCH /api/admin/users/:id/status` with `{ "disabled": true|false }`
21. `GET /api/admin/items`
22. `PATCH /api/admin/items/:id/status` with `{ "adminDisabled": true|false }`
23. `GET /api/admin/seller-applications`
24. `POST /api/admin/seller-applications/:id/review`

`PATCH /api/seller/items/:id` expects the complete item payload used by `POST /api/seller/items`.

All responses use `{ "ok": true, "data": ... }` or `{ "ok": false, "error": ... }`.

## Migration notes

The first four migrations are retained. The fifth forward migration maps old account statuses to `disabled`, old moderation to `adminDisabled`, old offer and transaction states to the simplified item/offer states, converts dynamic categories to the stable ids above, normalizes `readBy`, and removes the obsolete tables, columns and enum values. It does not reset the database.

## Deployment

The repository includes `render.yaml` for a Render web service, static site and PostgreSQL database. Render injects `DATABASE_URL` and generates `JWT_SECRET`; set `CLIENT_URL` to the public frontend URL. Create the first administrator with `npm run admin:create` from the Render shell. The test seed is intended for local use and is not run automatically in production.
