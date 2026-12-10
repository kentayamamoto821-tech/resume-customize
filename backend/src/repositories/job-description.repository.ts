import type {
  JobDescription,
  JobDescriptionData,
  JobDescriptionListQuery,
  JobDescriptionSummary,
} from '@resume/shared';
import { pool } from '../db/pool.js';
import { escapeLike } from '../utils/sql.js';

const EXCERPT_LENGTH = 200;

const BASE_COLUMNS = `
  id,
  title,
  company,
  source_url AS "sourceUrl",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

const SUMMARY_COLUMNS = `${BASE_COLUMNS},
  left(raw_text, ${EXCERPT_LENGTH}) AS excerpt,
  char_length(raw_text)             AS "textLength"
`;

const FULL_COLUMNS = `${BASE_COLUMNS}, raw_text AS "rawText"`;

// $1 is the ILIKE pattern, or NULL to match everything.
const SEARCH_FILTER =
  'WHERE $1::text IS NULL OR title ILIKE $1 OR company ILIKE $1 OR raw_text ILIKE $1';

async function findMany({ limit, offset, q }: JobDescriptionListQuery) {
  const pattern = q ? `%${escapeLike(q)}%` : null;
  const [items, count] = await Promise.all([
    pool.query<JobDescriptionSummary>(
      `SELECT ${SUMMARY_COLUMNS} FROM job_descriptions ${SEARCH_FILTER}
       ORDER BY created_at DESC, id DESC
       LIMIT $2 OFFSET $3`,
      [pattern, limit, offset],
    ),
    pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM job_descriptions ${SEARCH_FILTER}`,
      [pattern],
    ),
  ]);
  return { rows: items.rows, total: count.rows[0].total };
}

async function findById(id: number): Promise<JobDescription | null> {
  const { rows } = await pool.query<JobDescription>(
    `SELECT ${FULL_COLUMNS} FROM job_descriptions WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

async function create(input: JobDescriptionData): Promise<JobDescription> {
  const { rows } = await pool.query<JobDescription>(
    `INSERT INTO job_descriptions (title, company, source_url, raw_text)
     VALUES ($1, $2, $3, $4)
     RETURNING ${FULL_COLUMNS}`,
    [input.title, input.company, input.sourceUrl, input.rawText],
  );
  return rows[0];
}

async function update(id: number, input: JobDescriptionData): Promise<JobDescription | null> {
  const { rows } = await pool.query<JobDescription>(
    `UPDATE job_descriptions
     SET title = $1, company = $2, source_url = $3, raw_text = $4, updated_at = now()
     WHERE id = $5
     RETURNING ${FULL_COLUMNS}`,
    [input.title, input.company, input.sourceUrl, input.rawText, id],
  );
  return rows[0] ?? null;
}

async function remove(id: number): Promise<boolean> {
  const { rowCount } = await pool.query('DELETE FROM job_descriptions WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}

export const jobDescriptionRepository = { findMany, findById, create, update, remove };
