/**
 * Seed minimal : une company, un user, une API key.
 * Usage : npx ts-node -r tsconfig-paths/register scripts/seed.ts
 * Ou depuis le repo : ts-node scripts/seed.ts (après npm install)
 *
 * Prérequis : DB créée et .env configuré.
 */

import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

const PREFIX = 'sb_';

async function main() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_DATABASE ?? 'sales_brain',
    entities: [],
    synchronize: false,
  });

  await dataSource.initialize();

  const email = process.env.SEED_EMAIL ?? 'admin@salesbrain.dev';
  const password = process.env.SEED_PASSWORD ?? 'ChangeMe123!';
  const passwordHash = await bcrypt.hash(password, 10);

  const rows = await dataSource.query<Array<{ id: string }>>(`
    INSERT INTO companies (id, name, slug, active, "createdAt", "updatedAt")
    VALUES (gen_random_uuid(), 'Acme Corp', 'acme', true, NOW(), NOW())
    ON CONFLICT (slug) DO UPDATE SET "updatedAt" = NOW()
    RETURNING id
  `);
  const companyId = rows?.[0]?.id;
  if (!companyId) throw new Error('Could not get company id');

  await dataSource.query(`
    INSERT INTO users (id, company_id, email, "passwordHash", "firstName", "lastName", active, "createdAt", "updatedAt")
    VALUES (gen_random_uuid(), $1, $2, $3, 'Admin', 'User', true, NOW(), NOW())
    ON CONFLICT (email) DO NOTHING
  `, [companyId, email, passwordHash]);

  const secret = PREFIX + crypto.randomBytes(32).toString('hex');
  const keyHash = crypto.createHash('sha256').update(secret).digest('hex');
  const keyPrefix = secret.substring(0, 12);

  await dataSource.query(`
    INSERT INTO api_keys (id, company_id, name, key_hash, key_prefix, active, "createdAt")
    VALUES (gen_random_uuid(), $1, 'n8n default', $2, $3, true, NOW())
  `, [companyId, keyHash, keyPrefix]);

  console.log('Seed OK.');
  console.log('Company ID:', companyId);
  console.log('Login:', email, '/', password);
  console.log('API Key (for n8n, store securely):', secret);

  await dataSource.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
