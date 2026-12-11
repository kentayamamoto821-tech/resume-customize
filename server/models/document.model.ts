import type { DocumentFile } from '../../shared/index.js';
import { execute, selectRows } from '../config/db.js';

const DOCUMENT_COLUMNS = `
  id,
  file_name  AS fileName,
  mime_type  AS mimeType,
  size_bytes AS sizeBytes,
  created_at AS createdAt
`;

interface NewDocument {
  fileName: string;
  mimeType: string;
  content: Buffer;
}

function findAll(): Promise<DocumentFile[]> {
  return selectRows<DocumentFile>(
    `SELECT ${DOCUMENT_COLUMNS} FROM documents ORDER BY created_at DESC, id DESC`,
  );
}

async function findById(id: number): Promise<DocumentFile | null> {
  const rows = await selectRows<DocumentFile>(
    `SELECT ${DOCUMENT_COLUMNS} FROM documents WHERE id = ?`,
    [id],
  );
  return rows[0] ?? null;
}

async function findContent(
  id: number,
): Promise<{ fileName: string; mimeType: string; content: Buffer } | null> {
  const rows = await selectRows<{ fileName: string; mimeType: string; content: Buffer }>(
    'SELECT file_name AS fileName, mime_type AS mimeType, content FROM documents WHERE id = ?',
    [id],
  );
  return rows[0] ?? null;
}

async function create({ fileName, mimeType, content }: NewDocument): Promise<DocumentFile> {
  const { insertId } = await execute(
    `INSERT INTO documents (file_name, mime_type, size_bytes, content)
     VALUES (?, ?, ?, ?)`,
    [fileName, mimeType, content.length, content],
  );
  return (await findById(insertId))!;
}

async function remove(id: number): Promise<boolean> {
  const { affectedRows } = await execute('DELETE FROM documents WHERE id = ?', [id]);
  return affectedRows > 0;
}

export const documentModel = { findAll, findById, findContent, create, remove };
