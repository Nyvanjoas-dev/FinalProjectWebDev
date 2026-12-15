# EMFBAI — Architecture détaillée (frontend, backend, base de données)

Ce document décrit l'état réel du dépôt sur la branche `backend`. Il est volontairement factuel : il peut être donné à un évaluateur externe sans contexte supplémentaire.

---

## 1. Vue d'ensemble

EMFBAI est une place de marché entre particuliers pour objets et services. Le dépôt contient **deux applications distinctes** :

1. **Frontend** (`src/`) : application React/Vite autonome. Elle fonctionne par défaut en **mode démo** : toutes les données sont dans un état React en mémoire, initialisé depuis `src/data/initialData.js`. Aucune requête réseau n'est effectuée et les changements sont perdus au rechargement de la page.
2. **Backend** (`server/`) : API REST Express + PostgreSQL/Prisma, avec authentification JWT, modération, messagerie, offres, transactions et avis.

Un client API optionnel existe dans `src/lib/api.js`. Il n'est activé que si la variable `VITE_API_URL` est définie et **n'est pas encore branché sur `AppContext`** : le frontend n'appelle donc pas encore l'API. Ce point est important pour l'évaluation.

Périmètre volontairement exclu : favoris, paiements, livraison, cartes, temps réel, hébergement d'images. Aucun champ ni table correspondant n'existe.

---

## 2. Arborescence et responsabilités

```text
racine/
  src/                    Frontend React
    main.jsx              Point d'entrée (StrictMode, BrowserRouter, AppProvider)
    App.jsx               Table des routes + gardes de rôle
    context/
      AppContext.jsx      Tout l'état et toutes les actions métier (~1200 lignes)
    data/
      initialData.js      Jeu de données de démo (utilisé aussi par le seed backend)
    lib/
      api.js              Client fetch optionnel (VITE_API_URL, JWT localStorage)
    pages/                24 pages (publiques, auth, acheteur/vendeur, admin)
    components/           20 composants réutilisables
    utils/                constants.js, format.js, marketplace.js
    styles/               base.css, layout.css, components.css, pages.css, index.css
  server/                 API
    src/
      index.js            Démarrage, connexion Prisma, arrêt propre (SIGINT/SIGTERM)
      app.js              Middleware + montage des routes
      config/env.js       Validation Zod de l'environnement
      routes/index.js     Table des routes (≈50 endpoints)
      controllers/        10 contrôleurs
      middleware/         auth.js, validate.js, error.js
      lib/                http.js, token.js, password.js, prisma.js, serialize.js
      schemas/index.js    Tous les schémas Zod de requête
      services/mailer.js  Envoi d'e-mail de réinitialisation (Nodemailer)
    prisma/
      schema.prisma       12 modèles, 13 enums
      migrations/         4 migrations SQL
      seed.js             Seed transactionnel
      create-admin.js     Bootstrap admin idempotent
    tests/                Vitest + Supertest (18 tests sur PostgreSQL réelle)
    scripts/smoke.mjs     Vérification en lecture seule d'une API déployée
    prisma.config.ts      Config Prisma 7 (client généré, seed, datasource)
    docker-compose.yml    PostgreSQL 16 local
    package.json          Dépendances et scripts
  render.yaml             Blueprint Render (web service + base PostgreSQL)
  docs/
    DEPLOYMENT.md         Checklist de déploiement Render
    ARCHITECTURE.md       Ce document
  .env.example            VITE_API_URL (facultatif)
```

`node_modules/`, `dist/`, `server/generated/` et les fichiers `.env` sont ignorés par Git.

---

## 3. Frontend

### 3.1 Stack

- React 19.3.1, Vite 8.4.3, React Router 7.18.7, `lucide-react` 1.91.0.
- CSS pur, sans framework UI. Polices Oswald et Montserrat.
- Aucun store externe (Redux, Zustand…), aucune bibliothèque de requêtes (TanStack Query…).

### 3.2 Routage (`src/App.jsx`)

`BrowserRouter` + `AppProvider` dans `main.jsx`. `App.jsx` définit les routes sous un `Layout` commun :

| Groupe | Routes | Garde |
| --- | --- | --- |
| Public | `/`, `/explore`, `/items/:itemId`, `/profile`, `/profile/:userId` | aucune |
| Authentification | `/login`, `/register`, `/forgot-password`, `/reset-password` | aucune |
| Participants (BUYER/SELLER) | `/messages`, `/messages/:conversationId`, `/support`, `/report`, `/seller/apply` | `ProtectedRoute roles={['BUYER','SELLER']}` |
| Vendeurs | `/seller`, `/seller/items/new`, `/seller/items/:itemId/edit` | `ProtectedRoute sellerOnly` |
| Administrateurs | `/admin`, `/admin/seller-applications`, `/admin/users`, `/admin/items`, `/admin/categories`, `/admin/reports`, `/admin/support` | `ProtectedRoute adminOnly` |
| Divers | `*` | `NotFoundPage` |

`ProtectedRoute` est une **garde visuelle** : elle redirige les visiteurs vers `/login` avec retour à la page demandée, affiche un écran « accès refusé » selon le rôle, et redirige les acheteurs vers `/seller/apply`. Le composant indique explicitement que le backend doit appliquer la même restriction — ce qui est le cas (voir §4.5).

### 3.3 État et actions (`src/context/AppContext.jsx`)

`AppProvider` expose via `useApp()` :

**État** : `data` (12 collections) et `currentUserId`, plus `toast`/`showToast`/`clearToast`.

Collections de `data` : `users`, `sellerApplications`, `categories`, `items`, `conversations`, `messages`, `offers`, `transactions`, `reviews`, `reports`, `supportMessages`, `passwordResetRequests`.

**Actions** (toutes synchrones, retour `{ ok: true, ... }` ou `{ ok: false, error }`) :

- Auth : `login`, `logout`, `register`, `requestPasswordReset`, `issueResetToken`, `completePasswordReset`.
- Items : `createItem`, `updateItem`, `setItemStatus`, `deleteItem`.
- Messagerie : `getOrCreateConversation`, `sendMessage`, `markConversationRead`.
- Offres : `createOffer`, `respondToOffer` (`ACCEPT` / `REJECT` / `COUNTER`).
- Transactions/avis : `completeTransaction`, `disputeTransaction`, `addReview`.
- Candidature vendeur : `submitSellerApplication`, `reviewSellerApplication`.
- Signalements/modération : `submitReport`, `resolveReport` (`DISMISS` / `REMOVE_ITEM` / `SUSPEND_USER` / `BAN_USER`).
- Support : `submitSupportMessage`, `replySupportMessage`, `closeSupportMessage`.
- Admin : `suspendUser`, `reactivateUser`, `banUser`, `removeItem`, `restoreItem`, `addCategory`, `renameCategory`, `deleteCategory`.

Fonctions internes notables : `prepareItemFields` (validation partagée création/édition), `makeId`, `fail`, `adminError`, `nowIso`.

Règles métier appliquées côté frontend :
- `isMarketplaceParticipant` : seuls BUYER/SELLER actifs peuvent messageer, offrir, signaler, évaluer. Les ADMIN ne participent pas aux échanges.
- Statuts item : `ACTIVE` → `UNAVAILABLE` ou `SOLD` ; `UNAVAILABLE` → `ACTIVE` ; `SOLD` est terminal.
- `moderatedAt` distingue une mise hors ligne par l'administration d'une désactivation par le vendeur : le vendeur ne peut ni éditer, ni réactiver, ni supprimer un item modéré ; seul l'admin peut le restaurer.
- Un avis est toujours lié à une transaction `COMPLETED`, un seul avis par évaluateur et par transaction, jamais sur son propre profil.
- Offres : une seule offre `PENDING` par conversation ; une seule transaction `AGREED` par item/conversation.
- `requestPasswordReset` / `issueResetToken` simulent le parcours admin en mode démo ; l'API, elle, envoie un vrai e-mail.

### 3.4 Données de démo (`src/data/initialData.js`)

`createInitialData()` retourne une copie fraîche des 12 collections. Effectif : **13 utilisateurs**, **5 catégories** (Literature, Technology, Services, Furniture, Others), **25 items** (21 `ACTIVE`, 2 `SOLD`, 2 `UNAVAILABLE`), plus conversations, messages, offres, transactions, avis, signalements, messages de support et demandes de réinitialisation.

Items imposés présents : **Lenovo LOQ 15**, **Razer Viper V3 Pro SE**, **Valorant Coach**, **League of Legends Coach**.

Comptes de test (mot de passe `emfbai123`) : `sara@emfbai.test` (acheteuse), `maya@emfbai.test` (candidature en attente), `karim@emfbai.test` (vendeur), `admin@emfbai.test` (administrateur), et neuf autres comptes.

Nom de famille, numéro d'identité, **ville et quartier vivent uniquement dans `sellerApplications`** : aucun champ de localisation sur les items ni sur l'utilisateur.

### 3.5 Utilitaires et composants

- `utils/constants.js` : villes, catégories de support, motifs de signalement item/utilisateur, comptes de test, libellés de rôles, `TEST_PASSWORD`.
- `utils/format.js` : formatage monétaire/dates, slug.
- `utils/marketplace.js` : helpers **en lecture seule** dérivés de `data` (participant, résumé d'avis, transaction évaluable, compteur de non-lus, partenaire et aperçu de conversation, offre en attente, description d'une cible de signalement…). Les pages restent ainsi fines et les règles sont centralisées.
- Composants principaux : `ItemCard`, `ItemImagePlaceholder` (visuel local, aucune image uploadée), `ItemForm`, `ConversationList`, `OfferModal`, `ReviewModal`, `StatusBadge`, `Avatar`, `CategoryIcon`, `AdminTabs`, `ConfirmDialog`, `Modal`, `PageHeader`, `Layout`, `Navbar`, `Toast`, `EmptyState`, `RatingStars`, `Logo`, `ProtectedRoute`.
- Styles : 5 feuilles CSS organisées par couche (base, layout, components, pages, index).

### 3.6 Client API optionnel (`src/lib/api.js`)

- `VITE_API_URL` (ex. `https://emfbai-api.onrender.com/api`) ; `isApiMode` est `false` si la variable est vide — comportement démo inchangé.
- `api.get/post/patch/delete` : `fetch`, en-tête `Authorization: Bearer <token>` depuis `localStorage` (clé `emfbai_token`), parsing de l'enveloppe `{ ok, data }`, erreur `ApiClientError(message, status)` sur `{ ok: false }` ou HTTP non-2xx.
- Ce module est **prêt à l'emploi mais encore inutilisé** par `AppContext`.

---

## 4. Backend

### 4.1 Stack et configuration

Node ≥ 22.12, Express 5, PostgreSQL via Prisma 7.10.1 et `@prisma/adapter-pg` (client généré dans `server/generated/prisma`, ignoré par Git), Zod 4, `bcryptjs` (12 rounds), `jsonwebtoken`, `nodemailer`, Helmet, CORS, `express-rate-limit`, `dotenv`, Vitest + Supertest.

`config/env.js` valide toutes les variables avec Zod au démarrage. En production, deux contraintes explicites : `APP_URL` doit être en **HTTPS** et `SMTP_HOST` est **obligatoire** (réinitialisation de mot de passe). Le service refuse donc de démarrer avec une configuration incomplète. Le choix est documenté dans `docs/DEPLOYMENT.md`.

### 4.2 Middleware (`src/app.js`)

Ordre : `helmet()` → `cors({ origin: CLIENT_URL, credentials: true })` → `express.json({ limit: '100kb' })` → limiteur global (300 requêtes / 15 min, `/api/health` exclu) → limiteurs d'auth (30 tentatives) sur login/register/forgot/reset → routes `/api` → 404 → gestionnaire d'erreurs. `trust proxy = 1` en production (Render).

`ok(res, data, status = 200)` produit systématiquement `{ ok: true, data }` ; les erreurs produisent `{ ok: false, error, details? }`.

### 4.3 Table des routes (`src/routes/index.js`)

| Groupe | Endpoints | Contrôle(s) |
| --- | --- | --- |
| Santé | `GET /api/health` | `SELECT 1` en base, exempt de rate-limit |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`, `GET /auth/me`, `POST /auth/logout` | Zod ; `me`/`logout` authentifiés |
| Public | `GET /categories`, `GET /items`, `GET /items/:id`, `GET /users/:userId`, `GET /users/:userId/reviews` | détail item avec auth optionnelle |
| Messagerie | `GET/POST /conversations`, `GET /conversations/:id`, `POST /conversations/:id/messages`, `POST /conversations/:id/read` | authentifié + participant |
| Offres/échanges | `POST /offers`, `POST /offers/:id/respond`, `POST /transactions/:id/complete`, `/dispute`, `POST /reviews` | authentifié + participant + Zod |
| Vendeur | `GET/POST /seller/items`, `PATCH /seller/items/:id`, `PATCH .../status`, `DELETE ...`, `GET /seller-application/me`, `POST /seller-applications` | rôle `SELLER` (sauf candidature) |
| Membre | `GET/POST /reports`, `GET/POST /support` | authentifié + participant |
| Admin | `GET /admin/stats`, `/admin/users`, `PATCH /admin/users/:id/status`, `GET /admin/items`, `PATCH /admin/items/:id/status`, `POST/PATCH/DELETE /admin/categories`, `GET /admin/seller-applications`, `POST .../review`, `GET /admin/reports`, `POST .../resolve`, `GET /admin/support`, `POST .../reply`, `POST .../close` | rôle `ADMIN` + Zod |

### 4.4 Contrôleurs (10 fichiers)

- `auth.controller.js` : inscription (toujours BUYER actif), login, `me`, logout, forgot/reset. Réinitialisation : token aléatoire 32 octets stocké **hashé SHA-256**, valable 30 min, consommation atomique (`updateMany` conditionnel) dans une transaction, rotation de `tokenVersion` (révoque les JWT existants), rollback du token si l'envoi d'e-mail échoue. Message générique pour ne pas révéler l'existence du compte.
- `items.controller.js` : listing public filtré/trianglé/paginé (`q`, catégorie, type, prix, `sort`, `page`, `pageSize` ≤ 48), détail avec visibilité selon `status` et `seller.status`, listing vendeur, création/édition/changement de statut/suppression, listing admin avec filtre de statut, modération admin (`moderatedAt`).
- `conversations.controller.js` : création idempotente d'une conversation `(item, buyer)`, liste avec `unreadCount`, détail avec prix converti en nombre et compteur de non-lus, envoi de message, marquage comme lu.
- `offers.controller.js` : offre, acception/rejet/contre-offre, avec verrous et mises à jour conditionnelles.
- `transactions.controller.js` : completion (seller uniquement, passe l'item en `SOLD`) et litige (buyer uniquement), avis liés à une transaction `COMPLETED`.
- `applications.controller.js` : candidature vendeur (une seule par utilisateur), consultation, revue admin avec verrou `FOR UPDATE` et promotion BUYER → SELLER.
- `reports.controller.js` : signalement item/utilisateur, liste « mes signalements », résolution admin (`DISMISS` / retrait d'item / suspension / bannissement) dans une transaction avec `FOR UPDATE`.
- `support.controller.js` : messages de support, liste, réponse et clôture admin.
- `admin.controller.js` : statistiques, liste utilisateurs (avec dernière candidature), changement de statut avec verrou, gestion des catégories avec verrou et garde d'usage.
- `users.controller.js` : profil public et avis reçus.

### 4.5 Sécurité, concurrence et cohérence

- **Auth** : JWT signé avec issuer `emfbai-api`, `sub`, `role`, `ver` ; vérifié à chaque requête ; `ver` doit correspondre à `User.tokenVersion` → révocation possible après reset. `optionalAuthenticate` tolère un token invalide sur les routes publiques. `requireRole(...roles)` applique RBAC.
- **Validation** : tous les corps/query passent par Zod (`validate(schema, source)`), 422 avec détails par champ. Les mots de passe sont limités à 8–72 **octets** (bcrypt).
- **Concurrence** : index uniques partiels en base (une offre `PENDING` par conversation, une transaction `AGREED` par item, une transaction par conversation) + `SELECT ... FOR UPDATE` dans les transactions Prisma pour offres, candidatures, items, rapports, utilisateurs et catégories + `updateMany` conditionnels pour les transitions de statut.
- **Modération** : `Item.moderatedAt` marque une intervention admin ; le vendeur ne peut pas modifier/réactiver/supprimer l'item modéré, seul l'admin peut le restaurer. Les items d'un vendeur `SUSPENDED`/`BANNED` sont masqués au public mais visibles à l'admin.
- **Gestion d'erreurs** : mapping `ZodError` → 422, `PrismaClientKnownRequestError` P2002 → 409, P2025 → 404, `ApiError` → statut métier, reste → 500 journalisé.
- **E-mails** : Nodemailer ; en développement sans SMTP, le lien est affiché dans la console ; en production SMTP est exigé. Lien construit depuis `APP_URL` (HTTPS).

### 4.6 Tests et scripts

`server/tests/` : `setup.js` (PostgreSQL de test, `NODE_ENV=test`), `helpers.js` (fixtures : admin/vendeur/acheteur, catégorie, item), `auth.test.js`, `marketplace.test.js`. Vitest est configuré sans parallélisme de fichiers car les tests partagent la base. **18 tests passent** sur PostgreSQL réelle, dont les gardes de concurrence, la modération et la révocation de JWT.

Scripts npm : `dev`, `start`, `build` (`prisma generate`), `test`, `prisma:migrate`, `prisma:deploy`, `seed`, `admin:create`, `smoke`.

### 4.7 Déploiement

`render.yaml` décrit un web service `emfbai-api` (`rootDir: server`, build `npm ci && npm run build && npm run prisma:deploy`, health check `/api/health`) et une base `emfbai-db`. `JWT_SECRET` est généré par Render ; `DATABASE_URL` est injectée depuis la base ; `CLIENT_URL`, `APP_URL` et SMTP sont à renseigner. `prisma` est en dépendances de production (nécessaire au build Render). `docs/DEPLOYMENT.md` contient la checklist complète, y compris la création de l'administrateur via `npm run admin:create` dans le Shell Render. Le seed destructif est bloqué en production sauf `ALLOW_DESTRUCTIVE_SEED=true`.

---

## 5. Base de données

### 5.1 Moteur et outillage

PostgreSQL 16 local via `server/docker-compose.yml` (conteneur `emfbai-postgres`, port 5432, base/utilisateur `emfbai`, mot de passe local `postgres`). Prisma 7.10.1 avec `prisma-client-js`, sortie `server/generated/prisma`, configuration dans `prisma.config.ts`, adapter `@prisma/adapter-pg`. Deployment Render utilise la base gérée par Render.

### 5.2 Modèles (12) et enums (13)

Enums : `Role`, `UserStatus`, `ApplicationStatus`, `CategoryType`, `ItemType`, `ItemStatus`, `PriceType`, `Condition`, `OfferStatus`, `TransactionStatus`, `ReportTargetType`, `ReportStatus`, `SupportStatus`.

| Modèle | Champs clés | Relations / contraintes |
| --- | --- | --- |
| **User** | `id` (cuid), `firstName`, `email` unique, `passwordHash`, `tokenVersion` (défaut 0), `role`, `status`, `joinedAt` | 17 relations nommées (candidatures, items, conversations, messages, offres, transactions, avis, signalements, support, tokens de reset) |
| **SellerApplication** | `userId`, `lastName`, `identityNumber`, `city`, `neighborhood`, `status`, dates de revue, `reviewNote` | `@@unique([userId])` ; `user` en cascade, `reviewer` optionnel |
| **Category** | `name` unique, `slug` unique, `appliesTo` (`OBJECT`/`SERVICE`/`BOTH`) | items associés |
| **Item** | `title`, `description` (optionnel), `type`, `categoryId`, `sellerId`, `price Decimal(12,2)?`, `priceType`, `condition?`, `status`, `featured`, `moderatedAt?`, `createdAt`, `updatedAt` | index `(status, createdAt)`, `categoryId`, `sellerId` ; **aucun champ localisation ni image** |
| **Conversation** | `itemId`, `buyerId`, `sellerId`, `createdAt`, `lastActivityAt` | `@@unique([itemId, buyerId])`, index buyer/seller, item en cascade |
| **Message** | `conversationId`, `senderId`, `text`, `readBy String[]`, `createdAt` | index `(conversationId, createdAt)`, cascade |
| **Offer** | `negotiationId`, `conversationId`, `itemId`, `buyerId`, `sellerId`, `amount Decimal(12,2)`, `message`, `createdBy`, `createdByRole`, `status`, `createdAt` | index `(conversationId, status)` |
| **Transaction** | `itemId`, `conversationId?`, `offerId?` unique, `buyerId`, `sellerId`, `agreedPrice`, `status`, `completedAt?`, `disputeReason?` | index buyer/seller |
| **Review** | `transactionId`, `reviewerId`, `reviewedUserId`, `rating`, `comment`, `createdAt` | `@@unique([transactionId, reviewerId])`, cascade |
| **Report** | `reporterId`, `targetType`, `targetId`, `reason`, `details`, `status`, `resolvedBy?`, `resolvedAt?`, `resolution` | index `(status, createdAt)` |
| **SupportMessage** | `userId`, `subject`, `category`, `message`, `status`, `adminReply`, dates et auteur de la réponse | index `(userId, createdAt)`, cascade |
| **PasswordResetToken** | `userId`, `tokenHash` unique, `expiresAt`, `usedAt?`, `createdAt` | index `(userId, createdAt)`, cascade |

Les montants sont des `Decimal(12,2)` convertis en nombres dans les sérialiseurs. Les identifiants sont des `cuid()`. Les suppressions en cascade sont limitées aux enfants sans importance historique (messages, conversations, candidatures, support, tokens) ; les transactions et avis sont conservés.

### 5.3 Migrations (4)

1. `20261215010453_init` — schéma initial complet.
2. `20261215011000_unique_seller_application` — unicité d'une candidature par utilisateur.
3. `20261215012000_user_token_version` — colonne `tokenVersion` pour révoquer les JWT.
4. `20261215012100_marketplace_concurrency` — index partiels :
   - `Offer_one_pending_per_conversation` : une seule offre `PENDING` par conversation ;
   - `Transaction_one_agreed_per_item` : une seule transaction `AGREED` par item ;
   - `Transaction_one_per_conversation` : une seule transaction par conversation.

### 5.4 Seed et bootstrap

`prisma/seed.js` importe `createInitialData()` depuis le frontend (source unique de vérité), hachage `emfbai123`, et **efface puis recrée toutes les tables dans une seule transaction** (`maxWait` 10 s, `timeout` 120 s). Résultat vérifié : 13 utilisateurs, 25 items, 5 catégories et données de marché. En production, le seed refuse de tourner sans `ALLOW_DESTRUCTIVE_SEED=true`.

`prisma/create-admin.js` crée les 5 catégories (`skipDuplicates`) puis un administrateur depuis `ADMIN_EMAIL` / `ADMIN_FIRST_NAME` / `ADMIN_PASSWORD`, de façon idempotente.

---

## 6. Couche front/back — état d'intégration

| Élément | Frontend démo | API |
| --- | --- | --- |
| Données | `AppContext` en mémoire | PostgreSQL via Prisma |
| Auth | `currentUserId`, mot de passe en clair dans le jeu de test | JWT + bcrypt + `tokenVersion` |
| Règles métier | `AppContext` + `utils/marketplace.js` | contrôleurs + contraintes DB |
| Client | `src/lib/api.js` (inactif sans `VITE_API_URL`) | routes `/api` |
| Branchement effectif | **Non** — `AppContext` n'appelle pas encore `api` | — |

Le mode démo est donc la configuration par défaut et reste entièrement fonctionnel. La validation de l'API se fait via `npm test`, `npm run smoke` et `docs/DEPLOYMENT.md`.

---

## 7. Vérification et état Git

- Frontend : `npm run build` OK ; 241/241 contrôles navigateur (9 scénarios : UI, public, buyer, seller, admin, auth, edge, reviews, image).
- Backend : 18/18 tests Vitest+Supertest sur PostgreSQL ; `npm run build`, `npx prisma validate`, `npm audit` (0 vulnérabilité).
- Base : migration + seed validés sur une base vide ; smoke API local 5/5 (health, categories, items, login, me).
- Branche `backend` synchronisée avec `origin/backend`, arbre de travail propre. Derniers commits : documentation Render, client API optionnel, smoke check, clarification des variables.
