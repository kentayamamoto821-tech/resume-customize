import {
  educationVisibilitySchema,
  experienceVisibilitySchema,
  userVisibilitySchema,
  type ProfileData,
} from '@resume/shared';
import { pool } from '../db/pool.js';

/* Read-only access to a user's full profile (contact details, experience, education). */

interface UserRow {
  fullName: string;
  phone: string;
  email: string;
  linkedinUrl: string | null;
  jobTitle: string | null;
  visibility: unknown;
}

interface ExperienceRow {
  companyName: string;
  companyAddress: string | null;
  roleTitle: string;
  startMonth: string;
  endMonth: string | null;
  showInResume: boolean;
  visibility: unknown;
}

interface EducationRow {
  institution: string;
  degree: string;
  fieldOfStudy: string | null;
  graduationYear: number | null;
  showInResume: boolean;
  visibility: unknown;
}

async function findByUserId(userId: number): Promise<ProfileData | null> {
  const [user, experiences, educations] = await Promise.all([
    pool.query<UserRow>(
      `SELECT full_name    AS "fullName",
              phone,
              email,
              linkedin_url AS "linkedinUrl",
              job_title    AS "jobTitle",
              visibility
       FROM users WHERE id = $1`,
      [userId],
    ),
    pool.query<ExperienceRow>(
      `SELECT company_name                  AS "companyName",
              company_address               AS "companyAddress",
              role_title                    AS "roleTitle",
              to_char(start_date, 'YYYY-MM') AS "startMonth",
              to_char(end_date, 'YYYY-MM')   AS "endMonth",
              show_in_resume                AS "showInResume",
              visibility
       FROM experiences WHERE user_id = $1
       ORDER BY sort_order, id`,
      [userId],
    ),
    pool.query<EducationRow>(
      `SELECT institution,
              degree,
              field_of_study  AS "fieldOfStudy",
              graduation_year AS "graduationYear",
              show_in_resume  AS "showInResume",
              visibility
       FROM educations WHERE user_id = $1
       ORDER BY sort_order, id`,
      [userId],
    ),
  ]);

  const u = user.rows[0];
  if (!u) return null;

  // Visibility maps omit keys that are "shown"; the schemas fill in the defaults.
  return {
    ...u,
    visibility: userVisibilitySchema.parse(u.visibility),
    experiences: experiences.rows.map((e) => ({
      ...e,
      visibility: experienceVisibilitySchema.parse(e.visibility),
    })),
    educations: educations.rows.map((e) => ({
      ...e,
      visibility: educationVisibilitySchema.parse(e.visibility),
    })),
  };
}

export const profileRepository = { findByUserId };
