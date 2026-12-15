# EMFBAI

EMFBAI is a university marketplace for objects and services. Members can publish items, contact sellers, make a simple offer and arrange the exchange directly. The platform does not process payments, deliveries or shipping.

## Main features

- Browse and search items by keyword, category, type and price.
- Buyer, seller and administrator accounts.
- Manual seller application and approval.
- Messaging between buyers and sellers.
- Simple offers: a buyer proposes an amount, the seller accepts or refuses it.
- Accepting an offer marks the item as sold.
- Sellers can create, edit, deactivate and mark their items as sold.
- Basic administration of users, items and seller applications.

Categories are static: Literature, Technology, Services, Furniture and Others.

## Technology

- React and Vite
- React Router
- Plain CSS
- Lucide icons
- Oswald and Montserrat fonts
- Express and PostgreSQL with Prisma for the API

By default the browser version keeps its data locally in React state. The backend API is available in `server/` with its own setup and deployment instructions.

## Connect the frontend to the API

The frontend uses its local demo data unless `VITE_API_URL` is set at build time. To use the deployed API, add this environment variable to the static site on Render and rebuild:

```text
VITE_API_URL=https://your-api.onrender.com/api
```

Use the exact URL, without a trailing slash. The API must also set `CLIENT_URL` to the frontend origin, otherwise the browser blocks the requests. For a full demo with items and accounts, seed the API database from the Render shell.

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
  data/         Local demo data
  styles/       CSS styles
  utils/        Helpers and static constants
server/
  src/          API routes, controllers and middleware
  prisma/       Database schema, migrations and seed
  tests/        API integration tests
render.yaml    Render deployment blueprint
```
