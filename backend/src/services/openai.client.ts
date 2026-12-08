import { env } from '../config/env.js';
import { HttpError } from '../utils/http-error.js';
import { logger } from '../utils/logger.js';

/* Minimal OpenAI REST client (fetch only, no SDK). */

const REQUEST_TIMEOUT_MS = 90_000;
const VERIFY_TIMEOUT_MS = 15_000;

interface OpenAiErrorBody {
  error?: { message?: string; code?: string | null };
}

async function call(apiKey: string, path: string, init: RequestInit, timeoutMs: number) {
  let res: Response;
  try {
    res = await fetch(`${env.OPENAI_BASE_URL}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...init.headers,
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === 'TimeoutError';
    logger.warn(`OpenAI request to ${path} failed`, timedOut ? 'timeout' : err);
    throw new HttpError(
      timedOut ? 504 : 502,
      timedOut ? 'OpenAI took too long to respond' : 'Could not reach OpenAI',
    );
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as OpenAiErrorBody | null;
    const detail = body?.error?.message ?? res.statusText;
    if (res.status === 401) {
      throw new HttpError(401, 'OpenAI rejected the API key. Check it and save it again.');
    }
    if (res.status === 429) {
      throw new HttpError(429, `OpenAI rate limit or quota reached: ${detail}`);
    }
    logger.warn(`OpenAI ${path} returned ${res.status}: ${detail}`);
    throw new HttpError(502, `OpenAI error: ${detail}`);
  }
  return res;
}

/** Throws a 401 HttpError if OpenAI doesn't accept the key. */
async function verifyKey(apiKey: string): Promise<void> {
  await call(apiKey, '/models', { method: 'GET' }, VERIFY_TIMEOUT_MS);
}

interface ChatCompletionResponse {
  model: string;
  choices: { message: { content: string | null }; finish_reason: string }[];
}

/** Runs a chat completion in JSON mode and returns the parsed JSON answer. */
async function completeJson(
  apiKey: string,
  { system, user }: { system: string; user: string },
): Promise<{ json: unknown; model: string }> {
  const res = await call(
    apiKey,
    '/chat/completions',
    {
      method: 'POST',
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        response_format: { type: 'json_object' },
        temperature: 0.4,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    },
    REQUEST_TIMEOUT_MS,
  );

  const data = (await res.json()) as ChatCompletionResponse;
  const choice = data.choices?.[0];
  if (!choice?.message.content) throw new HttpError(502, 'OpenAI returned an empty answer');
  if (choice.finish_reason === 'length') {
    throw new HttpError(502, 'OpenAI’s answer was cut off. Try a shorter job description.');
  }

  try {
    return { json: JSON.parse(choice.message.content), model: data.model };
  } catch {
    throw new HttpError(502, 'OpenAI returned invalid JSON');
  }
}

export const openai = { verifyKey, completeJson };
