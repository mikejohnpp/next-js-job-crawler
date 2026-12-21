SELECT 1;

-- Insert only new job_postings that do not exist in jobs yet.
-- Existing jobs are never updated, so curated/enriched fields are preserved.
-- New rows are created as drafts; publishing remains a review/admin step.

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
    WHEN NULLIF(TRIM(jp.role_title), '') IS NOT NULL THEN TRIM(jp.role_title)
    WHEN length(TRIM(p.text_clean)) = 0 THEN 'Job posting'
    ELSE substr(
      TRIM(p.text_clean),
      1,
      min(160, instr(TRIM(p.text_clean) || char(10), char(10)) - 1)
    )
  END,
  NULLIF(TRIM(jp.company), ''),
  NULLIF(TRIM(jp.location_text), ''),
  CASE WHEN jp.is_remote = 1 THEN 1 ELSE 0 END,
  NULLIF(TRIM(jp.salary_text), ''),
  jp.salary_min,
  jp.salary_max,
  NULLIF(TRIM(jp.salary_currency), ''),
  NULLIF(TRIM(jp.salary_period), ''),
  CASE
    WHEN jp.salary_text IS NULL
      OR TRIM(jp.salary_text) = ''
      OR lower(TRIM(jp.salary_text)) IN ('unknown', 'unspecified')
    THEN 1
    ELSE 0
  END,
  COALESCE(
    NULLIF(TRIM(jp.employment_type), ''),
    (
      SELECT l.label_value
      FROM labels l
      WHERE l.post_id = p.id AND l.label_type = 'employment_type'
      ORDER BY l.confidence DESC, l.created_at DESC
      LIMIT 1
    ),
    'unknown'
  ),
  COALESCE(
    NULLIF(TRIM(jp.seniority), ''),
    (
      SELECT l.label_value
      FROM labels l
      WHERE l.post_id = p.id AND l.label_type = 'seniority'
      ORDER BY l.confidence DESC, l.created_at DESC
      LIMIT 1
    ),
    'unknown'
  ),
  COALESCE(
    NULLIF(TRIM(jp.role_category), ''),
    (
      SELECT l.label_value
      FROM labels l
      WHERE l.post_id = p.id AND l.label_type = 'role_category'
      ORDER BY l.confidence DESC, l.created_at DESC
      LIMIT 1
    ),
    'other_it'
  ),
  COALESCE(
    NULLIF(TRIM(jp.work_model), ''),
    (
      SELECT l.label_value
      FROM labels l
      WHERE l.post_id = p.id AND l.label_type = 'work_model'
      ORDER BY l.confidence DESC, l.created_at DESC
      LIMIT 1
    ),
    'unknown'
  ),
  p.text_clean,
  COALESCE(
    (
      SELECT GROUP_CONCAT(DISTINCT TRIM(s.value))
      FROM json_each(jp.summary) AS s
      WHERE TRIM(s.value) <> ''
    ),
    ''
  ),
  NULLIF(TRIM(jp.apply_url), ''),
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
    SELECT 1
    FROM jobs j
    WHERE j.source_post_id = p.id
  );

INSERT INTO job_skills (job_id, skill)
SELECT j.id, TRIM(s.value)
FROM jobs j
JOIN posts p ON p.id = j.source_post_id
JOIN job_postings jp ON jp.post_id = p.id,
json_each(jp.summary) AS s
WHERE jp.is_job = 1
  AND jp.is_spam = 0
  AND j.status = 'draft'
  AND TRIM(s.value) <> ''
ON CONFLICT(job_id, skill) DO NOTHING;