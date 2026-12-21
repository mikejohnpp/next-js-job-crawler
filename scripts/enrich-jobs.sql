SELECT 1;

-- Backfill missing/unknown job metadata from description_text.
-- Only touches canonical jobs; staging tables are not modified.
-- Safe to rerun: existing known values are preserved.

UPDATE jobs
SET
  location_text = CASE
    WHEN location_text = 'Hanoi'
      AND (lower(COALESCE(title, '')) LIKE '%bắc ninh%'
        OR lower(COALESCE(description_text, '')) LIKE '%bắc ninh%')
      THEN 'Bac Ninh'
    WHEN location_text IS NOT NULL AND location_text <> 'unknown' THEN location_text
    WHEN lower(COALESCE(description_text, '')) LIKE '%bắc ninh%'
      OR lower(COALESCE(description_text, '')) LIKE '%bac ninh%' THEN 'Bac Ninh'
    WHEN lower(COALESCE(description_text, '')) LIKE '%hà nội%'
      OR lower(COALESCE(description_text, '')) LIKE '%hanoi%' THEN 'Hanoi'
    WHEN lower(COALESCE(description_text, '')) LIKE '%tp.hcm%'
      OR lower(COALESCE(description_text, '')) LIKE '%hồ chí minh%'
      OR lower(COALESCE(description_text, '')) LIKE '%ho chi minh%'
      OR lower(COALESCE(description_text, '')) LIKE '% hcm %' THEN 'Ho Chi Minh City'
    WHEN lower(COALESCE(description_text, '')) LIKE '%đà nẵng%'
      OR lower(COALESCE(description_text, '')) LIKE '%da nang%' THEN 'Da Nang'
    WHEN lower(COALESCE(description_text, '')) LIKE '%hải phòng%'
      OR lower(COALESCE(description_text, '')) LIKE '%hai phong%' THEN 'Hai Phong'
    WHEN lower(COALESCE(description_text, '')) LIKE '%remote%'
      OR lower(COALESCE(description_text, '')) LIKE '%từ xa%' THEN 'remote'
    ELSE location_text
  END,
  employment_type = CASE
    WHEN employment_type IS NOT NULL AND employment_type <> 'unknown' THEN employment_type
    WHEN lower(COALESCE(description_text, '')) LIKE '%intern%'
      OR lower(COALESCE(description_text, '')) LIKE '%thực tập%' THEN 'internship'
    WHEN lower(COALESCE(description_text, '')) LIKE '%part-time%'
      OR lower(COALESCE(description_text, '')) LIKE '%part time%'
      OR lower(COALESCE(description_text, '')) LIKE '%bán thời gian%' THEN 'part_time'
    WHEN lower(COALESCE(description_text, '')) LIKE '%contract%'
      OR lower(COALESCE(description_text, '')) LIKE '%hợp đồng%' THEN 'contract'
    WHEN lower(COALESCE(description_text, '')) LIKE '%full-time%'
      OR lower(COALESCE(description_text, '')) LIKE '%full time%'
      OR lower(COALESCE(description_text, '')) LIKE '%toàn thời gian%' THEN 'full_time'
    ELSE employment_type
  END,
  seniority = CASE
    WHEN seniority IS NOT NULL AND seniority <> 'unknown' THEN seniority
    WHEN lower(COALESCE(description_text, '')) LIKE '%intern%'
      OR lower(COALESCE(description_text, '')) LIKE '%thực tập%' THEN 'intern'
    WHEN lower(COALESCE(description_text, '')) LIKE '%tech lead%'
      OR lower(COALESCE(description_text, '')) LIKE '%lead%'
      OR lower(COALESCE(description_text, '')) LIKE '%engineering manager%' THEN 'lead'
    WHEN lower(COALESCE(description_text, '')) LIKE '%senior%' THEN 'senior'
    WHEN lower(COALESCE(description_text, '')) LIKE '%mid%'
      OR lower(COALESCE(description_text, '')) LIKE '%middle%' THEN 'mid'
    WHEN lower(COALESCE(description_text, '')) LIKE '%junior%' THEN 'junior'
    ELSE seniority
  END,
  work_model = CASE
    WHEN work_model IS NOT NULL AND work_model <> 'unknown' THEN work_model
    WHEN lower(COALESCE(description_text, '')) LIKE '%remote%'
      OR lower(COALESCE(description_text, '')) LIKE '%từ xa%' THEN 'remote'
    WHEN lower(COALESCE(description_text, '')) LIKE '%hybrid%'
      OR lower(COALESCE(description_text, '')) LIKE '%kết hợp%' THEN 'hybrid'
    WHEN lower(COALESCE(description_text, '')) LIKE '%onsite%'
      OR lower(COALESCE(description_text, '')) LIKE '%trực tiếp%'
      OR lower(COALESCE(description_text, '')) LIKE '%tại chỗ%' THEN 'onsite'
    ELSE work_model
  END,
  updated_at = CURRENT_TIMESTAMP
WHERE status IN ('published', 'draft');