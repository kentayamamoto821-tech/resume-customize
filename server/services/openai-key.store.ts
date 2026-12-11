import type { OpenAiKeyStatus } from '../../shared/index.js';
import { env } from '../config/env.js';

/*
 * The OpenAI API key entered in the UI, kept only in this process's memory.
 * It is never written to the database, disk or logs, and is forgotten when it
 * expires or the server restarts.
 */

interface StoredKey {
  value: string;
  expiresAt: number;
}

let stored: StoredKey | null = null;

function current(): StoredKey | null {
  if (stored && stored.expiresAt <= Date.now()) stored = null;
  return stored;
}

function mask(key: string): string {
  return `sk-…${key.slice(-4)}`;
}

function save(apiKey: string): OpenAiKeyStatus {
  stored = { value: apiKey, expiresAt: Date.now() + env.OPENAI_KEY_TTL_MINUTES * 60_000 };
  return status();
}

function clear(): void {
  stored = null;
}

/** The saved key, or null if none is saved or it has expired. */
function get(): string | null {
  return current()?.value ?? null;
}

function status(): OpenAiKeyStatus {
  const key = current();
  return key
    ? { configured: true, maskedKey: mask(key.value), expiresAt: new Date(key.expiresAt).toISOString() }
    : { configured: false, maskedKey: null, expiresAt: null };
}

export const openAiKeyStore = { save, clear, get, status };
