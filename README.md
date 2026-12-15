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

The browser version keeps its data locally in React state. The backend API is available in `server/` with its own setup and deployment instructions. The frontend is not connected to the API yet.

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
