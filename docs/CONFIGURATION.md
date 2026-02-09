# Configuration — Marche à suivre

Guide pour configurer Sales Brain du premier démarrage jusqu’à l’utilisation avec n8n.

---

## 1. Fichier d’environnement

À la racine du projet, créez un fichier `.env` à partir de l’exemple :

```bash
copy .env.example .env
```

Ouvrez `.env` et adaptez si besoin :

| Variable | Rôle | POC (défaut) |
|----------|------|----------------|
| `PORT` | Port de l’API | `3000` |
| `DB_TYPE` | Type de base | `sqlite` |
| `DB_PATH` | Fichier SQLite | `./data/sales-brain.sqlite` |
| `JWT_SECRET` | Secret pour les tokens | Changez en prod (min. 32 caractères) |
| `OPENAI_API_KEY` | Clé API OpenAI (ou compatible) | Optionnel pour l’IA |
| `OPENAI_BASE_URL` | URL de l’API LLM | `https://api.openai.com/v1` |
| `OPENAI_MODEL` | Modèle utilisé | `gpt-4o-mini` |

Pour un POC, les valeurs par défaut suffisent. En production, mettez `DB_TYPE=postgres` et renseignez `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`.

---

## 2. Lancer l’application

```bash
npm install
npm run start:dev
```

L’API est disponible sur **http://localhost:3000**.  
Documentation interactive : **http://localhost:3000/api/docs**.

Interface web (UI légère) : **http://localhost:3000/ui**.

---

## 3. Premier démarrage (créer le premier compte)

Une seule fois, créez la première entreprise (company), un utilisateur admin et une API key pour n8n.

### Option A : Swagger (recommandé)

1. Ouvrez **http://localhost:3000/api/docs**.
2. Repérez **Auth** → **POST /auth/setup**.
3. Cliquez sur **Try it out**.
4. Corps de la requête exemple :

```json
{
  "companyName": "Ma Société",
  "email": "admin@masociete.com",
  "password": "MonMotDePasse123!"
}
```

5. Cliquez sur **Execute**.

La réponse contient notamment :
- `email` : l’email du compte
- `apiKey` : **à copier et conserver** (pour n8n), elle ne sera plus affichée
- `loginUrl` : pour se connecter plus tard

### Option B : cURL

```bash
curl -X POST http://localhost:3000/auth/setup -H "Content-Type: application/json" -d "{\"companyName\":\"Ma Société\",\"email\":\"admin@masociete.com\",\"password\":\"MonMotDePasse123!\"}"
```

Si vous appelez **une deuxième fois** `/auth/setup`, l’API répondra une erreur « déjà configurée ». Utilisez alors le login.

---

## 4. Se connecter (obtenir un JWT)

Pour les appels qui demandent un **Bearer token** (ex. créer une API key supplémentaire, appels métier depuis une app) :

1. **POST /auth/login** avec le même email / mot de passe que le setup.
2. Dans la réponse, récupérez `accessToken`.
3. Dans Swagger : **Authorize** → saisir `Bearer <accessToken>`.
4. Ou en cURL : `-H "Authorization: Bearer <accessToken>"`.

Exemple :

```bash
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@masociete.com\",\"password\":\"MonMotDePasse123!\"}"
```

---

## 5. Créer une API key supplémentaire (optionnel)

Si vous avez déjà fait le setup, vous pouvez créer d’autres API keys (ex. une par environnement n8n) :

1. Connectez-vous avec **POST /auth/login** et récupérez le JWT.
2. Appelez **POST /auth/api-keys** avec ce JWT et un body :

```json
{ "name": "n8n production" }
```

3. La réponse contient `secret` (l’API key) : **à enregistrer une seule fois**.

En-tête pour les requêtes avec API key : `X-API-Key: <secret>`.

---

## 6. Utiliser l’API depuis n8n

- **Authentification** : en-tête **X-API-Key** avec l’API key obtenue au setup (ou créée via **POST /auth/api-keys**).
- **Endpoints utiles** :
  - **POST /workflows/analyze** : envoyer un deal pour analyse (sponsor + recommandations IA).
  - **POST /execution-logs** : enregistrer une exécution ou une erreur de workflow.
  - **GET /ai/recommendations?dealId=...** : récupérer les décisions IA pour un deal.

Exemple dans n8n (node HTTP Request) :
- URL : `http://localhost:3000/workflows/analyze` (ou l’URL de votre serveur).
- Method : POST.
- Headers : `X-API-Key` = votre API key.
- Body (JSON) : `{ "title": "Deal X", "payload": { "contacts": [], "meetingNotes": "..." } }`.

---

## 7. IA (OpenAI)

- Si `OPENAI_API_KEY` est vide, l’analyse de deal renverra des réponses vides (pas d’appel LLM).
- Pour activer l’IA : renseigner `OPENAI_API_KEY` (et éventuellement `OPENAI_BASE_URL` / `OPENAI_MODEL`) dans `.env`, puis redémarrer l’app.

---

## Récapitulatif

| Étape | Action |
|-------|--------|
| 1 | `copy .env.example .env` puis ajuster si besoin |
| 2 | `npm run start:dev` |
| 3 | **Une fois** : POST **/auth/setup** (company + admin + API key) |
| 4 | Conserver l’**apiKey** pour n8n |
| 5 | Login : **POST /auth/login** pour obtenir un JWT si besoin |
| 6 | Dans n8n : utiliser **X-API-Key** sur les requêtes vers l’API |
