# Sales Brain

Couche **intelligence + contrôle** pour orchestrer des workflows commerciaux avec l’IA. S’intègre à **n8n** et à des outils externes (CRM, email, notes de réunion).

## Stack

- **Backend** : Node.js, TypeScript, NestJS
- **Base** : **SQLite** par défaut (POC, aucun serveur à installer), ou PostgreSQL pour la prod
- **Auth** : JWT (company + user) + API keys pour n8n
- **IA** : API OpenAI-compatible (prompts versionnés, validation JSON)

## Démarrage (POC — 3 commandes)

Aucune base à installer : SQLite = un fichier local. Pas de Docker, pas de PostgreSQL.

```bash
copy .env.example .env
npm install
npm run start:dev
```

La base est créée automatiquement dans `./data/sales-brain.sqlite` au premier lancement.  
API : http://localhost:3000 — Swagger : http://localhost:3000/api/docs
UI : http://localhost:3000/ui

Pour utiliser **PostgreSQL** plus tard : dans `.env` mettre `DB_TYPE=postgres` et renseigner `DB_HOST`, `DB_PORT`, etc., puis `npm run db:create` et `npm run db:migrate`.

API : http://localhost:3000  
Swagger : http://localhost:3000/api/docs
UI : http://localhost:3000/ui

## Redemarrer l'application

```bash
npm run start:dev
```

Si le port est deja utilise, arretez le process existant puis relancez la commande.

## Structure du projet

```
src/
  config/           # Configuration, TypeORM data source
  database/         # Module DB global
  common/           # Guards (JWT, tenant), décorateurs (CurrentUser, CompanyId)
  modules/
    auth/           # Login JWT, API keys, stratégie Passport
    companies/      # Entité Company
    users/          # Entité User (sales)
    workflows/      # Deals, POST /workflows/analyze (entrée n8n)
    ai/             # Prompts versionnés, appel LLM, schéma JSON, recommandations
    execution-logs/ # Logs d’exécution et erreurs
```

Voir [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/API.md](docs/API.md), [docs/DATABASE.md](docs/DATABASE.md).

## Créer un utilisateur (PIC / seed)

En l’absence d’endpoint d’inscription public, créer un user et une company en base (ou via script) et générer une API key pour n8n via un endpoint admin à ajouter. Exemple de hash bcrypt pour un mot de passe : utiliser un script Node ou un outil en ligne pour générer le hash, puis INSERT en SQL.

## Licence

Propriétaire.
