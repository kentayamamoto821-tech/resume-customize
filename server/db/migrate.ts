import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql, { type RowDataPacket } from 'mysql2/promise';
import { logger } from '../utils/logger.js';
import { connectionOptions } from '../config/db.js';

const migrationsDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  'migrations',
);

async function migrate() {
  // A migration file holds several statements, so this connection allows them.
  const connection = await mysql.createConnection({
    ...connectionOptions,
    multipleStatements: true,
  });
  try {
    await connection.query("SET time_zone = '+00:00'");
    await connection.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name       VARCHAR(255) NOT NULL PRIMARY KEY,
        applied_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
      )
    `);
    const [rows] = await connection.query<RowDataPacket[]>('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map((r) => r.name as string));

    const files = (await readdir(migrationsDir))
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      if (applied.has(file)) continue;
      const sql = await readFile(path.join(migrationsDir, file), 'utf8');
      // MySQL commits DDL statements implicitly, so a migration cannot be rolled back.
      // If one fails partway, fix the database by hand before running this again.
      await connection.query(sql);
      await connection.query('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
      logger.info(`Applied migration ${file}`);
    }
    logger.info('Migrations up to date');
  } finally {
    await connection.end();
  }
}

migrate().catch((err) => {
  logger.error('Migration failed', err);
  process.exit(1);
});
