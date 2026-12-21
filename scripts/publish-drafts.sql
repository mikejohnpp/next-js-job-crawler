SELECT 1;

-- Publish curated job-like drafts.
-- Excluded: 31151503427773152 (non-job) and 1189370407126506 (duplicate of 31153939347529560).
-- Existing published jobs are not touched.

UPDATE jobs
SET
  status = 'published',
  published_at = COALESCE(published_at, strftime('%Y-%m-%dT%H:%M:%SZ', source_published_at)),
  expires_at = CASE
    WHEN expires_at IS NULL THEN strftime('%Y-%m-%dT%H:%M:%SZ', datetime(source_published_at, '+30 days'))
    ELSE expires_at
  END,
  updated_at = CURRENT_TIMESTAMP
WHERE status = 'draft'
  AND source_post_id IN (
    'https://www.facebook.com/groups/268623039201252/:1190074983722715',
    'https://www.facebook.com/groups/268623039201252/:1190050193725194',
    'https://www.facebook.com/groups/268623039201252/:1189989900397890',
    'https://www.facebook.com/groups/268623039201252/:1189977507065796',
    'https://www.facebook.com/groups/268623039201252/:1189972127066334',
    'https://www.facebook.com/groups/268623039201252/:1189943197069227',
    'https://www.facebook.com/groups/laptrinhvienit/:31160310546892440',
    'https://www.facebook.com/groups/268623039201252/:1189873077076239',
    'https://www.facebook.com/groups/268623039201252/:1189859543744259',
    'https://www.facebook.com/groups/268623039201252/:1189839110412969',
    'https://www.facebook.com/groups/vieclamitvietnam/:29758404450478200',
    'https://www.facebook.com/groups/laptrinhvienit/:31158993613690800',
    'https://www.facebook.com/groups/laptrinhvienit/:31158986707024824',
    'https://www.facebook.com/groups/268623039201252/:1189778820418998',
    'https://www.facebook.com/groups/268623039201252/:1189760583754155',
    'https://www.facebook.com/groups/268623039201252/:1189760130420867',
    'https://www.facebook.com/groups/268623039201252/:1189743830422497',
    'https://www.facebook.com/groups/laptrinhvienit/:31153939347529560',
    'https://www.facebook.com/groups/laptrinhvienit/:31152588574331304',
    'https://www.facebook.com/groups/laptrinhvienit/:31148896154700546',
    'https://www.facebook.com/groups/laptrinhvienit/:31148091881447640',
    'https://www.facebook.com/groups/laptrinhvienit/:31147502271506601',
    'https://www.facebook.com/groups/laptrinhvienit/:31146853418238153',
    'https://www.facebook.com/groups/laptrinhvienit/:31146246741632154'
  );

INSERT INTO admin_audit (actor, action, entity_type, entity_id, after_json)
SELECT 'system', 'publish-drafts', 'job', id,
       json_object('status', status, 'published_at', published_at, 'expires_at', expires_at)
FROM jobs
WHERE status = 'published'
  AND source_post_id IN (
    'https://www.facebook.com/groups/268623039201252/:1190074983722715',
    'https://www.facebook.com/groups/268623039201252/:1190050193725194',
    'https://www.facebook.com/groups/268623039201252/:1189989900397890',
    'https://www.facebook.com/groups/268623039201252/:1189977507065796',
    'https://www.facebook.com/groups/268623039201252/:1189972127066334',
    'https://www.facebook.com/groups/268623039201252/:1189943197069227',
    'https://www.facebook.com/groups/laptrinhvienit/:31160310546892440',
    'https://www.facebook.com/groups/268623039201252/:1189873077076239',
    'https://www.facebook.com/groups/268623039201252/:1189859543744259',
    'https://www.facebook.com/groups/268623039201252/:1189839110412969',
    'https://www.facebook.com/groups/vieclamitvietnam/:29758404450478200',
    'https://www.facebook.com/groups/laptrinhvienit/:31158993613690800',
    'https://www.facebook.com/groups/laptrinhvienit/:31158986707024824',
    'https://www.facebook.com/groups/268623039201252/:1189778820418998',
    'https://www.facebook.com/groups/268623039201252/:1189760583754155',
    'https://www.facebook.com/groups/268623039201252/:1189760130420867',
    'https://www.facebook.com/groups/268623039201252/:1189743830422497',
    'https://www.facebook.com/groups/laptrinhvienit/:31153939347529560',
    'https://www.facebook.com/groups/laptrinhvienit/:31152588574331304',
    'https://www.facebook.com/groups/laptrinhvienit/:31148896154700546',
    'https://www.facebook.com/groups/laptrinhvienit/:31148091881447640',
    'https://www.facebook.com/groups/laptrinhvienit/:31147502271506601',
    'https://www.facebook.com/groups/laptrinhvienit/:31146853418238153',
    'https://www.facebook.com/groups/laptrinhvienit/:31146246741632154'
  )
  AND NOT EXISTS (
    SELECT 1 FROM admin_audit a
    WHERE a.action = 'publish-drafts' AND a.entity_id = jobs.id
  );