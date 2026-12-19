-- Migration 0002: publish the existing demo seed jobs.
-- Run once. Do not rerun after admin review, because this will republish drafts.
UPDATE jobs
SET
  status = 'published',
  published_at = COALESCE(published_at, source_published_at, created_at),
  expires_at = COALESCE(
    expires_at,
    strftime(
      '%Y-%m-%dT%H:%M:%SZ',
      datetime(COALESCE(source_published_at, created_at), '+30 days')
    )
  ),
  updated_at = CURRENT_TIMESTAMP
WHERE status = 'draft'
  AND is_spam = 0;

SELECT status, COUNT(*) AS count FROM jobs GROUP BY status;