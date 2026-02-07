/**
 * Crée la base PostgreSQL si elle n'existe pas.
 * Usage : node scripts/create-database.mjs
 * Variables : DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE (défaut: sales_brain)
 */
import pg from 'pg';

const database = process.env.DB_DATABASE || 'sales_brain';
const config = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: 'postgres', // on se connecte à la DB par défaut pour créer sales_brain
};

const client = new pg.Client(config);
try {
  await client.connect();
  const res = await client.query(
    `SELECT 1 FROM pg_database WHERE datname = $1`,
    [database],
  );
  if (res.rows.length === 0) {
    if (!/^[a-zA-Z0-9_]+$/.test(database)) {
      throw new Error('DB_DATABASE doit contenir uniquement lettres, chiffres et underscores');
    }
    await client.query(`CREATE DATABASE "${database.replace(/"/g, '""')}" ENCODING 'UTF8'`);
    console.log(`Base "${database}" créée.`);
  } else {
    console.log(`La base "${database}" existe déjà.`);
  }
} catch (err) {
  const msg = err?.message ?? err?.code ?? String(err);
  console.error('Erreur:', msg);
  if (err?.code) console.error('Code PostgreSQL:', err.code);
  process.exit(1);
} finally {
  await client.end();
}
