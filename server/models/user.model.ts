import type { User, UserCreateInput, UserListQuery, UserUpdateInput } from '../../shared/index.js';
import { escapeLike, execute, selectRows } from '../config/db.js';

const USER_COLUMNS = `
  id,
  full_name    AS fullName,
  phone,
  email,
  linkedin_url AS linkedinUrl,
  created_at   AS createdAt,
  updated_at   AS updatedAt
`;

// API field -> SQL column. Only these columns can be updated, so the dynamic
// SET clause in update() never interpolates user-supplied names.
const UPDATABLE_COLUMNS = {
  fullName: 'full_name',
  phone: 'phone',
  email: 'email',
  linkedinUrl: 'linkedin_url',
} as const satisfies Record<keyof UserUpdateInput, string>;

// The LIKE pattern, or NULL to match everything. The default collation is
// case-insensitive, so LIKE behaves like Postgres ILIKE here.
const SEARCH_FILTER = 'WHERE ? IS NULL OR full_name LIKE ? OR email LIKE ?';
const searchValues = (pattern: string | null) => [pattern, pattern, pattern];

async function findMany({ limit, offset, q }: UserListQuery) {
  const pattern = q ? `%${escapeLike(q)}%` : null;
  const [rows, count] = await Promise.all([
    selectRows<User>(
      `SELECT ${USER_COLUMNS} FROM users ${SEARCH_FILTER}
       ORDER BY created_at DESC, id DESC
       LIMIT ? OFFSET ?`,
      [...searchValues(pattern), limit, offset],
    ),
    selectRows<{ total: number }>(
      `SELECT COUNT(*) AS total FROM users ${SEARCH_FILTER}`,
      searchValues(pattern),
    ),
  ]);
  return { rows, total: Number(count[0].total) };
}

async function findById(id: number): Promise<User | null> {
  const rows = await selectRows<User>(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [id]);
  return rows[0] ?? null;
}

async function create(input: UserCreateInput): Promise<User> {
  const { insertId } = await execute(
    `INSERT INTO users (full_name, phone, email, linkedin_url)
     VALUES (?, ?, ?, ?)`,
    [input.fullName, input.phone, input.email, input.linkedinUrl ?? null],
  );
  return (await findById(insertId))!;
}

async function update(id: number, input: UserUpdateInput): Promise<User | null> {
  const sets: string[] = [];
  const values: unknown[] = [];

  for (const [field, column] of Object.entries(UPDATABLE_COLUMNS)) {
    const value = input[field as keyof UserUpdateInput];
    if (value === undefined) continue;
    values.push(value);
    sets.push(`${column} = ?`);
  }
  if (sets.length === 0) return findById(id);

  values.push(id);
  await execute(
    `UPDATE users
     SET ${sets.join(', ')}, updated_at = CURRENT_TIMESTAMP(3)
     WHERE id = ?`,
    values,
  );
  return findById(id);
}

async function remove(id: number): Promise<boolean> {
  const { affectedRows } = await execute('DELETE FROM users WHERE id = ?', [id]);
  return affectedRows > 0;
}

export const userModel = { findMany, findById, create, update, remove };
