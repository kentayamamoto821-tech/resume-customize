import { z } from 'zod';
import { MAX_JOB_DESCRIPTION_LENGTH } from './ai.js';
import { listQuerySchema } from './schemas.js';

/*
 * Saved job descriptions: the postings a candidate is targeting. The text is what
 * gets sent to the AI generator.
 */

export const MIN_JOB_DESCRIPTION_LENGTH = 20;

/** Body of POST /api/job-descriptions and PUT /api/job-descriptions/:id. */
export const jobDescriptionInputSchema = z.object({
  title: z.string().trim().min(1, 'Job title is required').max(200, 'Job title is too long'),
  company: z
    .string()
    .trim()
    .max(200, 'Company is too long')
    .nullish()
    .transform((v) => v || null),
  // http(s) only: the URL is rendered as a link, so javascript: and similar must be rejected.
  sourceUrl: z
    .url({ protocol: /^https?$/, error: 'Enter a valid http(s) URL' })
    .max(2000, 'URL is too long')
    .nullish()
    .transform((v) => v ?? null),
  rawText: z
    .string()
    .trim()
    .min(
      MIN_JOB_DESCRIPTION_LENGTH,
      `Paste the job description (at least ${MIN_JOB_DESCRIPTION_LENGTH} characters)`,
    )
    .max(MAX_JOB_DESCRIPTION_LENGTH, 'Job description is too long'),
});
export type JobDescriptionInput = z.input<typeof jobDescriptionInputSchema>;
export type JobDescriptionData = z.output<typeof jobDescriptionInputSchema>;

export const jobDescriptionListQuerySchema = listQuerySchema.extend({
  q: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => v || undefined),
});
export type JobDescriptionListQuery = z.infer<typeof jobDescriptionListQuerySchema>;

/** A list entry: everything but the full text, which can be long. */
export interface JobDescriptionSummary {
  id: number;
  title: string;
  company: string | null;
  sourceUrl: string | null;
  /** The start of the text, for previews. */
  excerpt: string;
  textLength: number;
  createdAt: string;
  updatedAt: string;
}

/** Response of GET/POST/PUT /api/job-descriptions/:id. */
export interface JobDescription extends Omit<JobDescriptionSummary, 'excerpt' | 'textLength'> {
  rawText: string;
}
