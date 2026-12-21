SELECT 1;

-- Fill obvious company names from draft titles. Only drafts with empty company.
-- Manual review is still required for ambiguous/third-party posts.

UPDATE jobs
SET
  company = CASE
    WHEN lower(title) LIKE '%nadat%' THEN 'NADAT'
    WHEN lower(title) LIKE '%chicilon%' THEN 'Chicilon Media'
    WHEN lower(title) LIKE '%lps securities%' THEN 'LPS Securities'
    WHEN lower(title) LIKE '%evotek%' THEN 'Evotek'
    WHEN lower(title) LIKE '%itsol%' THEN 'ITSOL'
    WHEN lower(title) LIKE '%marixa%' THEN 'Marixa'
    WHEN lower(title) LIKE '%hemidi%' THEN 'Hemidi'
    WHEN lower(title) LIKE '%software technology%' THEN 'Software Technology Co., LTD'
    ELSE company
  END,
  updated_at = CURRENT_TIMESTAMP
WHERE status = 'draft'
  AND (company IS NULL OR trim(company) = '');