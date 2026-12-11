-- MySQL 8.0.16+ schema (CHECK constraints and expression defaults are required).
--
-- Visibility maps are JSON objects of { fieldName: boolean }. A missing key means
-- "shown", so '{}' shows everything and fields added later are visible by default.
-- The allowed keys are defined by the shared zod schemas, not the database.
--
-- Timestamps are DATETIME in UTC: the app sets the session time zone to +00:00.

-- Candidate profiles: contact details, job title and per-field visibility.
CREATE TABLE users (
  id           INT          NOT NULL AUTO_INCREMENT,
  full_name    VARCHAR(200) NOT NULL,
  phone        VARCHAR(50)  NOT NULL,
  email        VARCHAR(255) NOT NULL,
  linkedin_url TEXT,
  job_title    TEXT,
  visibility   JSON         NOT NULL DEFAULT (JSON_OBJECT()),
  created_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT users_email_key UNIQUE (email),
  CONSTRAINT users_visibility_is_object CHECK (JSON_TYPE(visibility) = 'OBJECT'),
  INDEX users_created_at_idx (created_at DESC)
);

-- Work history. Periods are month-precision dates (stored as the 1st of the month);
-- end_date NULL means "Present".
CREATE TABLE experiences (
  id              INT         NOT NULL AUTO_INCREMENT,
  user_id         INT         NOT NULL,
  company_name    TEXT        NOT NULL,
  company_address TEXT,
  role_title      TEXT        NOT NULL,
  start_date      DATE        NOT NULL,
  end_date        DATE,
  highlights      JSON        NOT NULL DEFAULT (JSON_ARRAY()),
  sort_order      INT         NOT NULL DEFAULT 0,
  show_in_resume  BOOLEAN     NOT NULL DEFAULT TRUE,
  visibility      JSON        NOT NULL DEFAULT (JSON_OBJECT()),
  PRIMARY KEY (id),
  INDEX experiences_user_order_idx (user_id, sort_order),
  CONSTRAINT experiences_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT experiences_visibility_is_object CHECK (JSON_TYPE(visibility) = 'OBJECT'),
  CONSTRAINT experiences_start_is_month CHECK (DAYOFMONTH(start_date) = 1),
  CONSTRAINT experiences_end_is_month CHECK (end_date IS NULL OR DAYOFMONTH(end_date) = 1),
  CONSTRAINT experiences_period_order CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE educations (
  id              INT     NOT NULL AUTO_INCREMENT,
  user_id         INT     NOT NULL,
  institution     TEXT    NOT NULL,
  degree          TEXT    NOT NULL,
  field_of_study  TEXT,
  graduation_year INT,
  sort_order      INT     NOT NULL DEFAULT 0,
  show_in_resume  BOOLEAN NOT NULL DEFAULT TRUE,
  visibility      JSON    NOT NULL DEFAULT (JSON_OBJECT()),
  PRIMARY KEY (id),
  INDEX educations_user_order_idx (user_id, sort_order),
  CONSTRAINT educations_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT educations_visibility_is_object CHECK (JSON_TYPE(visibility) = 'OBJECT'),
  CONSTRAINT educations_graduation_year_range CHECK (graduation_year BETWEEN 1900 AND 2100)
);

-- Saved job descriptions. MEDIUMTEXT: postings may be up to 20,000 characters,
-- which can exceed TEXT's 64 KB limit in utf8mb4.
CREATE TABLE job_descriptions (
  id         INT         NOT NULL AUTO_INCREMENT,
  title      TEXT        NOT NULL,
  company    TEXT,
  source_url TEXT,
  raw_text   MEDIUMTEXT  NOT NULL,
  keywords   JSON        NOT NULL DEFAULT (JSON_ARRAY()),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  INDEX job_descriptions_created_at_idx (created_at DESC)
);

CREATE TABLE resumes (
  id                 INT         NOT NULL AUTO_INCREMENT,
  user_id            INT         NOT NULL,
  job_description_id INT         NOT NULL,
  theme              VARCHAR(20) NOT NULL,
  content            JSON        NOT NULL,
  created_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  INDEX resumes_user_id_idx (user_id),
  CONSTRAINT resumes_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT resumes_job_description_id_fkey FOREIGN KEY (job_description_id)
    REFERENCES job_descriptions (id) ON DELETE CASCADE
);

-- Imported files (PDFs). The bytes live in the row so the app needs no file storage.
-- MEDIUMBLOB holds up to 16 MB; uploads are capped at 10 MB.
CREATE TABLE documents (
  id         INT          NOT NULL AUTO_INCREMENT,
  file_name  VARCHAR(255) NOT NULL,
  mime_type  VARCHAR(100) NOT NULL,
  size_bytes INT          NOT NULL,
  content    MEDIUMBLOB   NOT NULL,
  created_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT documents_size_positive CHECK (size_bytes > 0),
  INDEX documents_created_at_idx (created_at DESC)
);
