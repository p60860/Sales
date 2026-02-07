# Sales Brain — Architecture haut niveau

## Vision

Sales Brain est la **couche intelligence + contrôle** d’un écosystème B2B où :
- **n8n** orchestre les workflows (connexions CRM, email, notes de réunion, etc.)
- **Sales Brain** analyse les interactions commerciales via l’IA, détecte un "power sponsor", et recommande ou déclenche des actions (tâches CRM, brouillons d’email, notifications).

## Choix technique : NestJS vs Express

**Recommandation : NestJS.**

| Critère | NestJS | Express |
|--------|--------|--------|
| Multi-tenant / modules | Modules natifs, DI, scoping par module | À construire à la main |
| Auth / Guards | Guards, décorateurs `@UseGuards`, `@CurrentUser()` | Middleware custom |
| Validation | `class-validator` + pipes intégrés | Middleware manuel |
| Évolutivité (PIC → V1) | Structure prête pour queues, microservices | Plus de glue code |
| API first | Controllers + Swagger simple | Idem mais moins intégré |

Pour un B2B SaaS API-first avec auth company+user, isolation tenant et évolutivité, **NestJS** apporte une base plus solide sans sur‑ingénierie.

---

## Composants et périmètre

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         EXTERNAL SYSTEMS                                     │
│  CRM (HubSpot, Salesforce…)  │  Email  │  Calendars  │  Meeting notes       │
└─────────────────────────────┴─────────┴─────────────┴──────────────────────┘
                                        │
                                        ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              n8n (Workflow Engine)                           │
│  • Triggers (webhook, schedule, CRM events)                                  │
│  • Nodes: HTTP Request → Sales Brain API                                     │
│  • Actions: Create task, send email, update CRM                               │
└─────────────────────────────────────────────────────────────────────────────┘
                                        │
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
            POST /workflows/analyze   GET /ai/recommendations   POST /execution-logs
                    │                   │                   │
┌───────────────────┴───────────────────┴───────────────────┴───────────────────┐
│                        SALES BRAIN (Backend API)                               │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌───────────┐ │
│  │   Auth      │ │  Companies  │ │   Users     │ │  Workflows  │ │    AI     │ │
│  │   (JWT)     │ │  (tenant)   │ │  (sales)    │ │  (orchestr) │ │  (LLM)    │ │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘ └───────────┘ │
│  ┌─────────────────────────────────────────────────────────────────────────┐  │
│  │                    Execution Logs (audit, errors)                         │  │
│  └─────────────────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────────────────┘
                                        │
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
            ┌───────────────┐   ┌───────────────┐   ┌───────────────┐
            │  PostgreSQL   │   │  LLM API      │   │  (future)     │
            │  (data)       │   │  (OpenAI-like)│   │  Redis/Queue  │
            └───────────────┘   └───────────────┘   └───────────────┘
```

---

## Flux de données principaux

### 1. Analyse d’un deal (depuis n8n)

1. n8n reçoit un trigger (ex. nouveau deal CRM, nouveau meeting).
2. n8n appelle **POST /workflows/analyze** avec `companyId`, `dealId`, payload (résumé deal, contacts, notes).
3. Le backend :
   - Vérifie le contexte (tenant, API key ou JWT).
   - Charge le deal (ou utilise le payload).
   - Appelle le **module AI** : prompt "sponsor + recommandations" avec version de prompt.
   - Valide la réponse LLM (JSON schema).
   - Persiste **SponsorAnalysis** + **AIRecommendation**.
   - Retourne à n8n : sponsor détecté, recommandations, actions suggérées.
4. n8n utilise la réponse pour créer des tâches CRM, brouillons d’email, etc.

### 2. Récupération des décisions IA

1. Client (ou n8n) appelle **GET /ai/recommendations?dealId=…** (ou par company/user).
2. Le backend filtre par tenant, retourne **SponsorAnalysis** + **AIRecommendation** pour le deal.
3. Utilisation : affichage dans une UI minimale ou branche conditionnelle dans n8n.

### 3. Log des exécutions et erreurs

1. n8n (ou le backend après un appel AI) envoie **POST /execution-logs** avec workflowId, dealId, status, erreur éventuelle.
2. Stockage en **WorkflowExecutionLog** pour audit et debug.
3. Pas de log des payloads sensibles en clair (option : hash ou pas de body).

---

## Isolation multi-tenant

- **Clé de routage** : `companyId` (ou dérivé du JWT / API key).
- Chaque requête API est associée à une company ; les requêtes DB sont toujours filtrées par `company_id`.
- Stratégie : **guard** qui injecte `companyId` depuis JWT ou header `X-Company-Id` + API key scope.
- Pas de partage de données entre companies (row-level par `company_id`).

---

## Endpoints API clés (résumé)

| Méthode | Route | Auth | Rôle |
|--------|--------|-----|------|
| POST | `/auth/login` | — | Login → JWT |
| POST | `/auth/me` | JWT | Contexte user + company |
| POST | `/auth/api-keys` | JWT | Créer une API key (n8n) |
| POST | `/workflows/analyze` | JWT ou API key | **Entrée n8n** : analyse deal → sponsor + recommandations |
| GET | `/ai/recommendations?dealId=` | JWT ou API key | Décisions IA pour un deal |
| POST | `/execution-logs` | JWT ou API key | **Entrée n8n** : log exécution / erreur |
| GET | `/execution-logs` | JWT ou API key | Liste des logs (tenant) |

## Intégration IA

- **Où sont les prompts** : `src/modules/ai/prompts/versions.ts`. Une version = `system` + `userTemplate` (placeholder `{{payload}}`).
- **Validation des réponses** : `src/modules/ai/schemas/sponsor-response.schema.ts` — schéma JSON + fonction `validateSponsorResponse()` (sans dépendance ajv pour rester léger ; on peut brancher ajv plus tard).
- **Versioning** : `DEFAULT_PROMPT_VERSION` + `promptVersion` dans le body de `POST /workflows/analyze` (ou header à ajouter si besoin). Chaque analyse persiste `prompt_version` en base.

## Déploiement

- **VPS-friendly** : une seule app Node (NestJS), une base PostgreSQL, variables d’environnement pour DB et clé LLM.
- Pas de Kubernetes requis pour le PIC/MVP ; scaling horizontal possible plus tard (stateless API).
