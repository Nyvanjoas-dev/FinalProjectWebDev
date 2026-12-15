# Déploiement Render — EMFBAI (API + frontend)

Check-list courte pour terminer le déploiement depuis le compte Render. Le code est déjà poussé sur la branche `backend`.

## Option rapide — frontend seulement (mode démo)

Pour obtenir une URL publique en quelques minutes, sans attendre la configuration SMTP de l'API :

1. Render Dashboard → **New → Static Site**.
2. Connecter le dépôt `Nyvanjoas-dev/FinalProjectWebDev`, branche **`backend`**.
3. Build command : `npm ci && npm run build`.
4. Publish directory : `dist`.
5. Ajouter une règle **Rewrite** : source `/*`, destination `/index.html` (navigation React Router).
6. Aucune variable d'environnement : le site démarre en mode démo autonome.
7. Chaque commit poussé sur `backend` déclenche un redéploiement automatique.

Le Blueprint complet (API + frontend + base) reste disponible ci-dessous pour la suite.

## 1. Créer le service

1. Render Dashboard → **New** → **Blueprint**.
2. Sélectionner le dépôt `Nyvanjoas-dev/FinalProjectWebDev`, branche **`backend`**.
3. Render lit `render.yaml` à la racine : API `emfbai-api` + site statique `emfbai-web` + base `emfbai-db`.
4. Builds lancés automatiquement :
   - API : `npm ci && npm run build && npm run prisma:deploy` (client Prisma + 4 migrations, aucune donnée de test).
   - Frontend : `npm ci && npm run build`, publié depuis `dist`, avec rewrite SPA vers `index.html`.
   - Le premier démarrage du plan gratuit peut prendre 1 à 2 minutes.
5. Noter les URL réelles affichées par Render (si un suffixe est ajouté aux noms, utiliser les URL affichées) :
   - API : `https://emfbai-api.onrender.com`
   - Frontend : `https://emfbai-web.onrender.com`

## 2. Variables à renseigner

⚠️ À remplir **avant** le premier démarrage : sans `APP_URL` en HTTPS et sans `SMTP_HOST`, le service s'arrête immédiatement (validation volontaire de la config de production).

Dans l'onglet **Environment** du service `emfbai-api` :

| Variable | Valeur | Remarque |
| --- | --- | --- |
| `CLIENT_URL` | `https://emfbai-web.onrender.com` | URL exacte du frontend (CORS), sans slash final. |
| `APP_URL` | URL HTTPS publique du frontend | **Obligatoire en HTTPS** : le service refuse de démarrer sinon. Sert à construire les liens de réinitialisation. |
| `SMTP_HOST` | ex. `smtp.gmail.com` | **Obligatoire en production**, sinon le service refuse de démarrer. |
| `SMTP_PORT` | `587` | Déjà renseigné par le blueprint. |
| `SMTP_SECURE` | `false` | `true` uniquement pour le port 465. |
| `SMTP_USER` | Adresse SMTP | |
| `SMTP_PASS` | Mot de passe d'application SMTP | |
| `MAIL_FROM` | `EMFBAI <no-reply@ton-domaine>` | |

`DATABASE_URL` est injectée automatiquement depuis `emfbai-db`, et `JWT_SECRET` est généré automatiquement par Render. Ne pas les modifier.

Dans l'onglet **Environment** du site statique `emfbai-web` :

| Variable | Valeur | Remarque |
| --- | --- | --- |
| `VITE_API_URL` | `https://emfbai-api.onrender.com/api` | Variable lue au build Vite : relancer un déploiement du frontend après modification. |

Sans `VITE_API_URL`, le frontend reste en mode démo autonome.

## 3. Vérifications

1. Ouvrir `https://<emfbai-api>.onrender.com/api/health` → `{"ok":true,"status":"healthy"}`.
   - Cette route interroge PostgreSQL et n'est pas limitée par le rate limiter.
2. Vérification en une commande (lecture seule) :

   ```bash
   API_URL=https://<emfbai-api>.onrender.com/api npm run smoke
   ```

   Avec un compte existant, ajouter `SMOKE_EMAIL` et `SMOKE_PASSWORD` pour vérifier aussi le login JWT.
3. Tester la réinitialisation de mot de passe : le lien envoyé doit commencer par `APP_URL` (HTTPS).

## 4. Créer l'administrateur

Dans l'onglet **Shell** du service `emfbai-api` (le répertoire courant est déjà `server/`) :

```bash
export ADMIN_EMAIL='admin@ton-domaine.com'
export ADMIN_FIRST_NAME='Nadia'
export ADMIN_PASSWORD='un-mot-de-passe-long'
npm run admin:create
```

La commande crée aussi les cinq catégories par défaut (Literature, Technology, Services, Furniture, Others). Elle est idempotente : relancer ne crée pas de doublon.

**Ne pas exécuter `npm run seed` en production** : il est bloqué par défaut et écraserait la base.

## 5. Dépannage

- `APP_URL must use HTTPS in production` → renseigner une URL `https://...`.
- `SMTP_HOST is required in production` → renseigner le SMTP ou reporter le déploiement.
- Erreur CORS dans le navigateur → `CLIENT_URL` doit être exactement l'origine du frontend.
- `PrismaClientInitializationError` → vérifier que `DATABASE_URL` est bien injectée et que la migration `prisma migrate deploy` est passée dans les logs de build.
- Compte admin oublié → relancer `npm run admin:create` avec les mêmes variables.

## 6. Frontend

Le frontend fonctionne actuellement en mode démo (données en mémoire, aucune requête réseau). Le branchement sur l'API se fera avec la variable `VITE_API_URL=https://<emfbai-api>.onrender.com/api` une fois l'API validée.
