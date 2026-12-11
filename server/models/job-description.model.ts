import type {
  JobDescription,
  JobDescriptionData,
  JobDescriptionListQuery,
  JobDescriptionSummary,
} from '../../shared/index.js';
import { escapeLike, execute, selectRows } from '../config/db.js';

const EXCERPT_LENGTH = 200;

const BASE_COLUMNS = `
  id,
  title,
  company,
  source_url AS sourceUrl,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

const SUMMARY_COLUMNS = `${BASE_COLUMNS},
  LEFT(raw_text, ${EXCERPT_LENGTH}) AS excerpt,
  CHAR_LENGTH(raw_text)             AS textLength
`;

const FULL_COLUMNS = `${BASE_COLUMNS}, raw_text AS rawText`;

// The LIKE pattern, or NULL to match everything. The default collation is
// case-insensitive, so LIKE behaves like Postgres ILIKE here.
const SEARCH_FILTER = 'WHERE ? IS NULL OR title LIKE ? OR company LIKE ? OR raw_text LIKE ?';
const searchValues = (pattern: string | null) => [pattern, pattern, pattern, pattern];

async function findMany({ limit, offset, q }: JobDescriptionListQuery) {
  const pattern = q ? `%${escapeLike(q)}%` : null;
  const [rows, count] = await Promise.all([
    selectRows<JobDescriptionSummary>(
      `SELECT ${SUMMARY_COLUMNS} FROM job_descriptions ${SEARCH_FILTER}
       ORDER BY created_at DESC, id DESC
       LIMIT ? OFFSET ?`,
      [...searchValues(pattern), limit, offset],
    ),
    selectRows<{ total: number }>(
      `SELECT COUNT(*) AS total FROM job_descriptions ${SEARCH_FILTER}`,
      searchValues(pattern),
    ),
  ]);
  return { rows, total: Number(count[0].total) };
}

async function findById(id: number): Promise<JobDescription | null> {
  const rows = await selectRows<JobDescription>(
    `SELECT ${FULL_COLUMNS} FROM job_descriptions WHERE id = ?`,
    [id],
  );
  return rows[0] ?? null;
}

async function create(input: JobDescriptionData): Promise<JobDescription> {
  const { insertId } = await execute(
    `INSERT INTO job_descriptions (title, company, source_url, raw_text)
     VALUES (?, ?, ?, ?)`,
    [input.title, input.company, input.sourceUrl, input.rawText],
  );
  return (await findById(insertId))!;
}

async function update(id: number, input: JobDescriptionData): Promise<JobDescription | null> {
  await execute(
    `UPDATE job_descriptions
     SET title = ?, company = ?, source_url = ?, raw_text = ?, updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ?`,
    [input.title, input.company, input.sourceUrl, input.rawText, id],
  );
  return findById(id);
}

async function remove(id: number): Promise<boolean> {
  const { affectedRows } = await execute('DELETE FROM job_descriptions WHERE id = ?', [id]);
  return affectedRows > 0;
}

export const jobDescriptionModel = { findMany, findById, create, update, remove };
