import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  RESUME_PROMPT_CANDIDATE_PLACEHOLDER,
  RESUME_PROMPT_JOB_PLACEHOLDER,
  buildResumeUserPrompt,
  openAiKeyInputSchema,
} from './ai.js';

test('buildResumeUserPrompt fills both placeholders', () => {
  const prompt = buildResumeUserPrompt(
    { fullName: 'Ada Lovelace', experiences: [], educations: [] },
    '  Senior engineer, TypeScript  ',
  );
  assert.ok(prompt.includes('"fullName": "Ada Lovelace"'));
  assert.ok(prompt.includes('Senior engineer, TypeScript\n'));
  assert.ok(!prompt.includes(RESUME_PROMPT_CANDIDATE_PLACEHOLDER));
  assert.ok(!prompt.includes(RESUME_PROMPT_JOB_PLACEHOLDER));
});

test('buildResumeUserPrompt inserts "$" sequences literally', () => {
  const prompt = buildResumeUserPrompt(
    { fullName: 'A', experiences: [], educations: [] },
    'Pay: $& $1 $$',
  );
  assert.ok(prompt.includes('Pay: $& $1 $$'));
});

test('openAiKeyInputSchema trims and requires an sk- key', () => {
  assert.equal(openAiKeyInputSchema.parse({ apiKey: ' sk-proj-abc_123 ' }).apiKey, 'sk-proj-abc_123');
  assert.equal(openAiKeyInputSchema.safeParse({ apiKey: 'abc' }).success, false);
  assert.equal(openAiKeyInputSchema.safeParse({ apiKey: '' }).success, false);
});
