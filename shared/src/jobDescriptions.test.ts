import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { jobDescriptionInputSchema } from './jobDescriptions.js';

const TEXT = 'We are hiring a frontend engineer with React and TypeScript experience.';

describe('jobDescriptionInputSchema', () => {
  it('trims fields and turns empty optional fields into null', () => {
    const parsed = jobDescriptionInputSchema.parse({
      title: '  Frontend Engineer ',
      company: '   ',
      rawText: `  ${TEXT}  `,
    });
    assert.deepEqual(parsed, {
      title: 'Frontend Engineer',
      company: null,
      sourceUrl: null,
      rawText: TEXT,
    });
  });

  it('requires a title and enough text', () => {
    const result = jobDescriptionInputSchema.safeParse({ title: ' ', rawText: 'too short' });
    assert.equal(result.success, false);
    const paths = result.error!.issues.map((i) => i.path[0]);
    assert.deepEqual(paths.sort(), ['rawText', 'title']);
  });

  it('accepts only http(s) source URLs', () => {
    const ok = jobDescriptionInputSchema.safeParse({
      title: 'Engineer',
      sourceUrl: 'https://jobs.example.com/123',
      rawText: TEXT,
    });
    assert.equal(ok.success, true);

    const bad = jobDescriptionInputSchema.safeParse({
      title: 'Engineer',
      sourceUrl: 'javascript:alert(1)',
      rawText: TEXT,
    });
    assert.equal(bad.success, false);
  });
});
