SELECT 1;

-- Review queue for drafts: show metadata and flag still-missing fields.
-- This script does not modify data.

SELECT
  id,
  title,
  company,
  location_text,
  employment_type,
  seniority,
  work_model,
  apply_url,
  quality_score,
  source_published_at,
  source_url,
  CASE WHEN company IS NULL OR trim(company) = '' THEN 1 ELSE 0 END AS missing_company,
  CASE WHEN location_text IS NULL OR trim(location_text) = '' THEN 1 ELSE 0 END AS missing_location,
  CASE WHEN employment_type IS NULL OR employment_type = 'unknown' THEN 1 ELSE 0 END AS missing_employment_type,
  CASE WHEN seniority IS NULL OR seniority = 'unknown' THEN 1 ELSE 0 END AS missing_seniority,
  CASE WHEN work_model IS NULL OR work_model = 'unknown' THEN 1 ELSE 0 END AS missing_work_model,
  CASE WHEN apply_url IS NULL OR trim(apply_url) = '' THEN 1 ELSE 0 END AS missing_apply_url,
  CASE WHEN quality_score IS NULL OR quality_score <= 0 THEN 1 ELSE 0 END AS missing_quality
FROM jobs
WHERE status = 'draft'
ORDER BY source_published_at DESC, id DESC;