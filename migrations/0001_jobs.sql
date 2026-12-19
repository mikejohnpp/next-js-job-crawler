-- Migration 0001: canonical published-job schema and initial seed.
-- Comments are intentionally in English per project convention.

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  source_post_id TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  company TEXT,
  location_text TEXT,
  is_remote INTEGER,
  salary_text TEXT,
  salary_min INTEGER,
  salary_max INTEGER,
  salary_currency TEXT,
  salary_period TEXT,
  salary_unknown INTEGER NOT NULL DEFAULT 1,
  employment_type TEXT,
  seniority TEXT,
  role_category TEXT,
  work_model TEXT,
  description_text TEXT,
  skills_text TEXT,
  apply_url TEXT,
  source_url TEXT,
  source_platform TEXT,
  source_published_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived', 'expired')),
  quality_score REAL,
  is_spam INTEGER NOT NULL DEFAULT 0,
  published_at TEXT,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS job_skills (
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  skill TEXT NOT NULL,
  PRIMARY KEY (job_id, skill)
);

CREATE INDEX IF NOT EXISTS idx_job_skills_skill ON job_skills(skill);
CREATE INDEX IF NOT EXISTS idx_jobs_listing
  ON jobs(status, published_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_status_published
  ON jobs(status, published_at DESC)
  WHERE status = 'published';

CREATE TABLE IF NOT EXISTS admin_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  before_json TEXT,
  after_json TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DROP TRIGGER IF EXISTS jobs_ai;
DROP TRIGGER IF EXISTS jobs_au;
DROP TRIGGER IF EXISTS jobs_ad;
DROP TABLE IF EXISTS jobs_fts;

CREATE VIRTUAL TABLE jobs_fts USING fts5(
  title,
  company,
  location_text,
  description_text,
  skills_text,
  content = 'jobs',
  content_rowid = 'rowid',
  tokenize = "unicode61 remove_diacritics 2"
);

CREATE TRIGGER jobs_ai AFTER INSERT ON jobs BEGIN
  INSERT INTO jobs_fts(rowid, title, company, location_text, description_text, skills_text)
  VALUES (new.rowid, new.title, new.company, new.location_text, new.description_text, new.skills_text);
END;

CREATE TRIGGER jobs_au AFTER UPDATE ON jobs BEGIN
  INSERT INTO jobs_fts(jobs_fts, rowid, title, company, location_text, description_text, skills_text)
  VALUES ('delete', old.rowid, old.title, old.company, old.location_text, old.description_text, old.skills_text);
  INSERT INTO jobs_fts(rowid, title, company, location_text, description_text, skills_text)
  VALUES (new.rowid, new.title, new.company, new.location_text, new.description_text, new.skills_text);
END;

CREATE TRIGGER jobs_ad AFTER DELETE ON jobs BEGIN
  INSERT INTO jobs_fts(jobs_fts, rowid, title, company, location_text, description_text, skills_text)
  VALUES ('delete', old.rowid, old.title, old.company, old.location_text, old.description_text, old.skills_text);
END;

INSERT INTO jobs (
  id,
  source_post_id,
  slug,
  title,
  company,
  location_text,
  is_remote,
  salary_text,
  salary_min,
  salary_max,
  salary_currency,
  salary_period,
  salary_unknown,
  employment_type,
  seniority,
  role_category,
  work_model,
  description_text,
  skills_text,
  apply_url,
  source_url,
  source_platform,
  source_published_at,
  status,
  quality_score,
  is_spam,
  published_at,
  expires_at
)
SELECT
  p.id,
  p.id,
  'job-' || COALESCE(strftime('%Y-%m-%d', p.published_at), 'unknown') || '-' || substr(p.id, -16),
  CASE
    WHEN NULLIF(TRIM(p.title), '') IS NOT NULL THEN TRIM(p.title)
    WHEN length(TRIM(p.text_clean)) = 0 THEN 'Job posting'
    ELSE substr(
      TRIM(p.text_clean),
      1,
      min(160, instr(TRIM(p.text_clean) || char(10), char(10)) - 1)
    )
  END,
  NULL,
  NULL,
  NULL,
  NULLIF(TRIM(jp.salary_text), ''),
  NULL,
  NULL,
  NULL,
  NULL,
  CASE
    WHEN jp.salary_text IS NULL
      OR TRIM(jp.salary_text) = ''
      OR lower(TRIM(jp.salary_text)) IN ('unknown', 'unspecified')
    THEN 1
    ELSE 0
  END,
  COALESCE(
    (SELECT l.label_value FROM labels l
     WHERE l.post_id = p.id AND l.label_type = 'employment_type'
     ORDER BY l.confidence DESC, l.created_at DESC LIMIT 1),
    'unknown'
  ),
  COALESCE(
    (SELECT l.label_value FROM labels l
     WHERE l.post_id = p.id AND l.label_type = 'seniority'
     ORDER BY l.confidence DESC, l.created_at DESC LIMIT 1),
    'unknown'
  ),
  COALESCE(
    (SELECT l.label_value FROM labels l
     WHERE l.post_id = p.id AND l.label_type = 'role_category'
     ORDER BY l.confidence DESC, l.created_at DESC LIMIT 1),
    'other_it'
  ),
  COALESCE(
    (SELECT l.label_value FROM labels l
     WHERE l.post_id = p.id AND l.label_type = 'work_model'
     ORDER BY l.confidence DESC, l.created_at DESC LIMIT 1),
    'unknown'
  ),
  p.text_clean,
  COALESCE(
    (SELECT GROUP_CONCAT(DISTINCT value) FROM json_each(jp.summary)),
    ''
  ),
  NULL,
  p.url,
  p.platform,
  p.published_at,
  'draft',
  COALESCE(jp.quality_score, 0),
  COALESCE(jp.is_spam, 0),
  NULL,
  NULL
FROM posts p
JOIN job_postings jp ON jp.post_id = p.id
WHERE jp.is_job = 1
  AND jp.is_spam = 0
  AND NOT EXISTS (
    SELECT 1 FROM jobs j WHERE j.source_post_id = p.id
  );

INSERT INTO job_skills (job_id, skill)
SELECT j.id, TRIM(s.value)
FROM jobs j
JOIN job_postings jp ON jp.post_id = j.source_post_id,
json_each(jp.summary) AS s
WHERE TRIM(s.value) <> ''
  AND NOT EXISTS (
    SELECT 1 FROM job_skills js
    WHERE js.job_id = j.id AND js.skill = TRIM(s.value)
  );

INSERT INTO jobs_fts(jobs_fts) VALUES('rebuild');