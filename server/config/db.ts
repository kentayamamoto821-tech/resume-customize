import mysql, { type PoolOptions, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';
import { logger } from '../utils/logger.js';
import { env } from './env.js';

/* MySQL connection pool and the small helpers every model uses. */

/** Shared connection settings; the migration runner adds `multipleStatements`. */
export const connectionOptions = {
  uri: env.DATABASE_URL,
  // DATETIME columns hold UTC. 'Z' makes the driver read and write them as UTC,
  // and the session time zone below makes CURRENT_TIMESTAMP and NOW() UTC too.
  timezone: 'Z',
  charset: 'utf8mb4',
  // MySQL has no boolean type: BOOLEAN is TINYINT(1). Return it as true/false.
  typeCast(field, next) {
    if (field.type === 'TINY' && field.length === 1) {
      const value = field.string();
      return value === null ? null : value === '1';
    }
    return next();
  },
} satisfies PoolOptions;

export const pool = mysql.createPool({ ...connectionOptions, connectionLimit: 10 });

// Typed as the callback pool: its 'connection' event passes a callback-style connection.
pool.pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'", (err) => {
    if (err) logger.error('Failed to set the session time zone', err);
  });
});

export async function isDatabaseReachable(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

/** Runs a SELECT and returns its rows typed as T. */
export async function selectRows<T>(sql: string, values: unknown[] = []): Promise<T[]> {
  const [rows] = await pool.query<RowDataPacket[]>(sql, values);
  return rows as T[];
}

/** Runs an INSERT, UPDATE or DELETE and returns the driver's result header. */
export async function execute(sql: string, values: unknown[] = []): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>(sql, values);
  return result;
}

/** Escapes LIKE wildcards so user input is matched literally (backslash is MySQL's LIKE escape). */
export function escapeLike(value: string): string {
  return value.replace(/[\%_]/g, '\$&');
}

/**
 * True for a unique-key violation, optionally only for the named key.
 * MySQL reports the key only in the message: "Duplicate entry 'x' for key 'users.users_email_key'"
 * (8.0.19+ prefixes the table name; older versions give just the key name).
 */
export function isUniqueViolation(err: unknown, key?: string): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const { code, sqlMessage } = err as { code?: unknown; sqlMessage?: unknown };
  if (code !== 'ER_DUP_ENTRY') return false;
  if (key === undefined) return true;
  const match = /for key '(?:[^'.]+\.)?([^']+)'$/.exec(typeof sqlMessage === 'string' ? sqlMessage : '');
  return match?.[1] === key;
}
