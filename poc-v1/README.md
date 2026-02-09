# n8n-Sales Rules — POC V1

Minimal POC to demonstrate:
1) n8n orchestrates Gmail → HubSpot → Slack
2) a separate UI manages business rules

Single-tenant, SQLite, Prisma, Next.js App Router.

## Stack

- UI: Next.js (App Router) + TypeScript
- Backend: Next.js API routes
- DB: SQLite + Prisma

## Local run (no Docker)

```bash
cd poc-v1
npm install
set DATABASE_URL=file:./dev.db
npx prisma migrate dev --name init
npm run seed
npm run dev
```

Open http://localhost:3000

## Docker compose

```bash
cd poc-v1
docker compose up --build
```

## Data model

Rule:
```
{ id, name, enabled, sourceApp, targetApp, conditionsJson, actionsJson, createdAt }
```

RuleRunLog:
```
{ id, ruleId, inputJson, outputJson, status, createdAt }
```

## API endpoints

### POST /api/events/gmail
Receives normalized Gmail payload, evaluates rules, returns:
```
{ "matchedRuleIds":[...], "actions": { "hubspot":[...], "slack":[...] } }
```

### CRUD /api/rules
- GET /api/rules
- POST /api/rules
- PATCH /api/rules/:id

### GET /api/runs
List last 20 rule executions.

## n8n workflow (Gmail → HubSpot → Slack)

Nodes to create in n8n:

1. **Gmail Trigger**
2. **HTTP Request** (POST)
   - URL: `http://localhost:3000/api/events/gmail`
   - JSON body: map Gmail fields to normalized schema
3. **HubSpot nodes**
   - for each `actions.hubspot[]` entry
4. **Slack node**
   - for each `actions.slack[]` entry

Normalized event example:
```json
{
  "email": {
    "subject": "Pricing request",
    "from": "alice@acme.com",
    "fromDomain": "acme.com",
    "firstName": "Alice",
    "lastName": "Doe"
  },
  "meta": { "source": "gmail" }
}
```

## Tests

```bash
npm run test
```

## Étapes après démarrage (UI + n8n)

### 1) UI (http://localhost:3000)
1. Va dans **Règles**
2. Clique **Nouvelle règle**
3. Remplis :
   - Nom (ex: "Lead chaud Gmail")
   - Target app: HubSpot ou Slack
   - Conditions: `email.subject containsAny demo, pricing`
   - Actions: `upsertContact` ou `postMessage`
4. Enregistre la règle
5. Va dans **Exécutions** pour voir les logs

### 2) n8n
1. Crée un workflow
2. Ajoute **Gmail Trigger**
3. Ajoute **HTTP Request** (POST)
   - URL: `http://localhost:3000/api/events/gmail`
   - Body JSON (mapping) :
```json
{
  "email": {
    "subject": "{{ $json.subject }}",
    "from": "{{ $json.from.email }}",
    "fromDomain": "{{ $json.from.email.split('@')[1] }}",
    "firstName": "{{ $json.from.name.split(' ')[0] }}",
    "lastName": "{{ $json.from.name.split(' ')[1] }}"
  },
  "meta": { "source": "gmail" }
}
```
4. Traite la réponse :
   - `actions.hubspot` → HubSpot nodes
   - `actions.slack` → Slack node
