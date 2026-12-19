# Database migrations

## 0001_jobs.sql

Thêm schema chuẩn hoá cho job đã publish:

- `jobs`: job canonical, status `draft/published/archived/expired`, slug, salary, labels, description, source info.
- `job_skills`: quan hệ job–skill, lấy từ `job_postings.summary` (JSON array).
- `admin_audit`: bảng chờ cho tác vụ admin sau này.
- `jobs_fts`: FTS5 external content, `unicode61 remove_diacritics 2`, có trigger giữ đồng bộ.

Seed ban đầu đọc từ `posts` + `job_postings` + `labels`, chỉ lấy `is_job = 1` và `is_spam = 0`, và đặt tất cả job ở `draft` để admin review. Không tự điền company/location/apply_url nếu dữ liệu gốc trống.

## Áp dụng

Khi có Wrangler config cho D1:

```bash
npx wrangler d1 migrations apply it-job-crawler --remote
```

Lưu ý: D1 HTTP `/query` không cho dùng `BEGIN`/`COMMIT` SQL; migration được áp như một lô statement. Với production, nên dùng Wrangler migrations/batch và backup trước.

## Kiểm tra sau migration

```sql
SELECT COUNT(*) FROM jobs;              -- 32
SELECT COUNT(*) FROM job_skills;        -- 333
SELECT COUNT(*) FROM jobs_fts;          -- 32
SELECT status, COUNT(*) FROM jobs GROUP BY status;
```

FTS tiếng Việt có dấu:

```sql
SELECT COUNT(*) FROM jobs_fts WHERE jobs_fts MATCH 'luong';
SELECT COUNT(*) FROM jobs_fts WHERE jobs_fts MATCH 'bac ninh';
```

Kết quả kỳ vọng: `luong` 16, `bac ninh` 3 (theo dữ liệu hiện tại).

## Backup

Xem `backups/2026-12-19/README.md` (local, ignored) cho ghi chú export D1 và snapshot logic.