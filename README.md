# EMFBAI

EMFBAI is a peer-to-peer marketplace for objects and services. Members can publish items, contact sellers, negotiate offers and arrange exchanges directly. The platform does not process payments, deliveries or shipping.

## Main features

- Browse and search items by keyword, category, type and price.
- Buyer, seller and administrator accounts.
- Manual seller application and approval.
- Messaging, offers and counter-offers between buyers and sellers.
- Seller confirmation of completed exchanges.
- Reviews linked to completed transactions.
- Item reporting and contact with the administration.
- Administration of users, items, categories, seller applications, reports and support messages.

## Technology

- React and Vite
- React Router
- Plain CSS
- Lucide icons
- Oswald and Montserrat fonts
- Express and PostgreSQL with Prisma for the API

The browser version keeps its data locally. The backend API is available in `server/` with its own setup and deployment instructions.

## Run locally

```bash
npm install
npm run dev
```

## Backend API

See `server/README.md` for PostgreSQL, environment variables, migrations, tests and Render deployment.

## Test accounts

All test accounts use the password `emfbai123`.

| Role | Email |
| --- | --- |
| Buyer | `sara@emfbai.test` |
| Buyer with a pending seller application | `maya@emfbai.test` |
| Seller | `karim@emfbai.test` |
| Administrator | `admin@emfbai.test` |

## Project structure

```text
src/
  components/   Reusable interface components
  pages/        Application pages
  context/      Application state and actions
  data/         Local data
  styles/       CSS styles
  utils/        Helpers and constants
server/
  src/          API routes, controllers and middleware
  prisma/       Database schema, migrations and seed
  tests/        API integration tests
render.yaml    Render deployment blueprint
```
