# Sales Brain — Endpoints API

## Authentification

- **JWT** : après `POST /auth/login` avec `{ "email", "password" }`, envoyer `Authorization: Bearer <token>`.
- **API Key** (n8n, intégrations) : header `X-API-Key: <secret>`.

Tous les endpoints (sauf login) exigent **soit** JWT **soit** API key. Le contexte `companyId` (tenant) est dérivé automatiquement.

---

## Endpoints principaux

| Méthode | Route | Description |
|--------|-------|-------------|
| POST | `/auth/login` | Login → JWT |
| POST | `/auth/me` | Utilisateur courant (JWT) |
| POST | `/workflows/analyze` | Analyse d’un deal (sponsor + recommandations) — **appelé par n8n** |
| GET | `/ai/recommendations?dealId=` | Décisions IA pour un deal |
| POST | `/execution-logs` | Log d’exécution / erreur — **appelé par n8n** |
| GET | `/execution-logs` | Liste des logs (tenant) |

---

## Détail

### POST /workflows/analyze

Body (JSON) :

```json
{
  "dealId": "uuid optionnel",
  "externalId": "id CRM optionnel",
  "title": "Nom du deal",
  "value": 10000,
  "stage": "negotiation",
  "payload": {
    "contacts": [...],
    "meetingNotes": "...",
    "summary": "..."
  },
  "promptVersion": "v1"
}
```

Réponse : `dealId`, `analysisId`, `powerSponsorId`, `powerSponsorLabel`, `confidence`, `promptVersion`, `recommendations[]` (id, actionType, title, description, payload).

### POST /execution-logs

Body :

```json
{
  "workflowId": "n8n workflow id",
  "dealId": "uuid",
  "status": "success | error",
  "errorMessage": "si erreur",
  "metadata": {}
}
```

---

## Sécurité SaaS

- **Isolation tenant** : chaque requête est associée à une company ; les données sont filtrées par `company_id`.
- **API keys** : créées par company, stockées en hash (SHA-256) ; le secret en clair n’est retourné qu’à la création.
- **Rate limiting** : Throttler NestJS (par défaut 100 req/min), configurable via `THROTTLE_TTL` / `THROTTLE_LIMIT`.
