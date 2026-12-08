import { z } from 'zod';
import type { ResumeData } from './profile.js';

/*
 * OpenAI-backed resume content generation.
 *
 * The prompt lives here so the backend sends exactly what the UI shows.
 */

// ---- prompt -----------------------------------------------------------------

export const RESUME_PROMPT_CANDIDATE_PLACEHOLDER = '{{candidate}}';
export const RESUME_PROMPT_JOB_PLACEHOLDER = '{{jobDescription}}';

export const RESUME_SYSTEM_PROMPT = `You are an expert resume writer and career coach.
You tailor a candidate's resume content to a specific job description.

Rules:
- Use only facts present in the candidate profile. Never invent employers, titles, dates, degrees or metrics.
- Rephrase and prioritise the candidate's real experience so it matches the job's skills and keywords.
- Write concise, achievement-oriented bullet points that start with a strong action verb.
- Keep the summary to 2-4 sentences.
- List at most 15 skills, most relevant to the job first.
- Respond with a single JSON object only, no markdown, in exactly this shape:
{
  "summary": string,
  "skills": string[],
  "experiences": [
    { "companyName": string, "roleTitle": string, "highlights": string[] }
  ]
}
- "experiences" must follow the order of the candidate profile and contain 2-5 highlights each.`;

export const RESUME_USER_PROMPT_TEMPLATE = `Candidate profile (JSON):
${RESUME_PROMPT_CANDIDATE_PLACEHOLDER}

Target job description:
"""
${RESUME_PROMPT_JOB_PLACEHOLDER}
"""

Write the tailored resume content for this candidate and job.`;

/** Fills the user prompt template with the candidate profile and the job description. */
export function buildResumeUserPrompt(candidate: ResumeData, jobDescription: string): string {
  // Function replacers so "$&"-style sequences in the input are inserted literally.
  return RESUME_USER_PROMPT_TEMPLATE.replace(RESUME_PROMPT_CANDIDATE_PLACEHOLDER, () =>
    JSON.stringify(candidate, null, 2),
  ).replace(RESUME_PROMPT_JOB_PLACEHOLDER, () => jobDescription.trim());
}

// ---- API key ----------------------------------------------------------------

/** Body of PUT /api/ai/key. */
export const openAiKeyInputSchema = z.object({
  apiKey: z
    .string()
    .trim()
    .min(1, 'API key is required')
    .max(500, 'API key is too long')
    .regex(/^sk-[\w-]+$/, 'OpenAI keys start with "sk-"'),
});
export type OpenAiKeyInput = z.infer<typeof openAiKeyInputSchema>;

/** Response of GET/PUT /api/ai/key. The key itself is never sent back. */
export interface OpenAiKeyStatus {
  configured: boolean;
  /** e.g. "sk-…abcd" */
  maskedKey: string | null;
  /** When the temporarily saved key is forgotten (ISO time). */
  expiresAt: string | null;
}

// ---- generation -------------------------------------------------------------

export const MAX_JOB_DESCRIPTION_LENGTH = 20_000;

/** Body of POST /api/ai/resume-content. */
export const generateResumeContentSchema = z.object({
  userId: z.number().int().positive('Choose a user'),
  jobDescription: z
    .string()
    .trim()
    .min(20, 'Paste the job description (at least 20 characters)')
    .max(MAX_JOB_DESCRIPTION_LENGTH, 'Job description is too long'),
});
export type GenerateResumeContentInput = z.infer<typeof generateResumeContentSchema>;

/** What the model must return; also used to validate its answer. */
export const resumeContentSchema = z.object({
  summary: z.string(),
  skills: z.array(z.string()),
  experiences: z.array(
    z.object({
      companyName: z.string(),
      roleTitle: z.string(),
      highlights: z.array(z.string()),
    }),
  ),
});
export type ResumeContent = z.infer<typeof resumeContentSchema>;

/** Response of POST /api/ai/resume-content. */
export interface GenerateResumeContentResult {
  content: ResumeContent;
  model: string;
}
