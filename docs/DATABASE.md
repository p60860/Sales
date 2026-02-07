# Schéma base de données (PostgreSQL)

## Mise en place

1. **Créer la base** (une fois) :
   ```bash
   npm run db:create
   ```
   Ou à la main : `psql -U postgres -c "CREATE DATABASE sales_brain ENCODING 'UTF8';"`

2. **Configurer `.env`** avec `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` (défaut : `sales_brain`).

3. **Exécuter les migrations** (création des tables) :
   ```bash
   npm run db:migrate
   ```
   Cela fait un `npm run build` puis lance les migrations TypeORM.

4. **(Optionnel)** Données de test : après le premier démarrage de l’app, lancer le seed (voir `scripts/seed.ts`).

---

## Tables

### companies

| Colonne | Type | Description |
|--------|------|-------------|
| id | uuid PK | |
| name | varchar(255) | |
| slug | varchar(255) unique, nullable | |
| active | boolean default true | |
| createdAt | timestamptz | |
| updatedAt | timestamptz | |

### users

| Colonne | Type | Description |
|--------|------|-------------|
| id | uuid PK | |
| company_id | uuid FK → companies | |
| email | varchar(255) | |
| password_hash | varchar(255) | |
| first_name | varchar(255) nullable | |
| last_name | varchar(255) nullable | |
| active | boolean default true | |
| createdAt | timestamptz | |
| updatedAt | timestamptz | |

### api_keys

| Colonne | Type | Description |
|--------|------|-------------|
| id | uuid PK | |
| company_id | uuid FK → companies | |
| name | varchar(255) | |
| key_hash | varchar(255) | Hash SHA-256 du secret |
| key_prefix | varchar(20) | Préfixe (ex. sb_xxx) pour identification |
| active | boolean default true | |
| createdAt | timestamptz | |

### deals

| Colonne | Type | Description |
|--------|------|-------------|
| id | uuid PK | |
| company_id | uuid FK → companies | |
| external_id | varchar(255) nullable | ID CRM |
| title | varchar(500) nullable | |
| value | decimal(12,2) nullable | |
| stage | varchar(50) nullable | |
| payload | jsonb nullable | Données pour l’IA |
| createdAt | timestamptz | |
| updatedAt | timestamptz | |

### sponsor_analyses

| Colonne | Type | Description |
|--------|------|-------------|
| id | uuid PK | |
| deal_id | uuid FK → deals | |
| power_sponsor_id | varchar(255) nullable | |
| power_sponsor_label | varchar(500) nullable | |
| confidence | decimal(5,4) nullable | 0–1 |
| prompt_version | varchar(50) default 'v1' | |
| raw_response | jsonb nullable | |
| createdAt | timestamptz | |

### ai_recommendations

| Colonne | Type | Description |
|--------|------|-------------|
| id | uuid PK | |
| sponsor_analysis_id | uuid FK → sponsor_analyses | |
| action_type | varchar(50) | crm_task, email_draft, notification, other |
| title | text nullable | |
| description | text nullable | |
| payload | jsonb nullable | |
| executed | boolean default false | |
| executed_at | timestamptz nullable | |
| createdAt | timestamptz | |

### workflow_execution_logs

| Colonne | Type | Description |
|--------|------|-------------|
| id | uuid PK | |
| company_id | uuid FK → companies | |
| workflow_id | varchar(255) nullable | |
| deal_id | uuid nullable | |
| status | varchar(50) | |
| error_message | text nullable | |
| metadata | jsonb nullable | |
| createdAt | timestamptz | |

---

En développement, TypeORM peut créer les tables via `synchronize: true` (désactivé en production). Pour la prod, utiliser les migrations : `npm run migration:generate` puis `npm run migration:run`.
