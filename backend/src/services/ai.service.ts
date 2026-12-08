import {
  RESUME_SYSTEM_PROMPT,
  buildResumeUserPrompt,
  resumeContentSchema,
  toResumeData,
  type GenerateResumeContentInput,
  type GenerateResumeContentResult,
  type OpenAiKeyStatus,
} from '@resume/shared';
import { openai } from './openai.client.js';
import { profileRepository } from '../repositories/profile.repository.js';
import { HttpError, notFound } from '../utils/http-error.js';
import { openAiKeyStore } from './openai-key.store.js';

function getKeyStatus(): OpenAiKeyStatus {
  return openAiKeyStore.status();
}

/** Checks the key with OpenAI, then keeps it in memory for a limited time. */
async function saveKey(apiKey: string): Promise<OpenAiKeyStatus> {
  await openai.verifyKey(apiKey);
  return openAiKeyStore.save(apiKey);
}

function clearKey(): void {
  openAiKeyStore.clear();
}

async function generateResumeContent({
  userId,
  jobDescription,
}: GenerateResumeContentInput): Promise<GenerateResumeContentResult> {
  const apiKey = openAiKeyStore.get();
  if (!apiKey) {
    throw new HttpError(412, 'Add your OpenAI API key first. Saved keys expire after a while.');
  }

  const profile = await profileRepository.findByUserId(userId);
  if (!profile) throw notFound('User');

  const { json, model } = await openai.completeJson(apiKey, {
    system: RESUME_SYSTEM_PROMPT,
    // Only what the user chose to show on the resume is sent to OpenAI.
    user: buildResumeUserPrompt(toResumeData(profile), jobDescription),
  });

  const parsed = resumeContentSchema.safeParse(json);
  if (!parsed.success) {
    throw new HttpError(502, 'OpenAI’s answer didn’t have the expected shape. Try again.');
  }
  return { content: parsed.data, model };
}

export const aiService = { getKeyStatus, saveKey, clearKey, generateResumeContent };
