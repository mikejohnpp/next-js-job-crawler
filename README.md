# Next.js Job Crawler

Web ứng dụng để xem, tìm kiếm và quản trị công việc IT. Dự án dùng Next.js App Router, TypeScript và Tailwind CSS; dữ liệu công việc sẽ được lưu trong Cloudflare D1 và cung cấp qua API.

Các file kế hoạch/spec do tác giả tạo được giữ local và gitignore, không đưa lên Git.

## Requirements

- Node.js 20+ (đã test với Node 24)
- npm

## Getting Started

```bash
npm install
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000).

## Scripts

```bash
npm run dev      # chạy development server Next.js
npm run build    # build production Next.js
npm start        # chạy production build Next.js
npm run lint     # chạy ESLint

npm run dev:vinext     # chạy Cloudflare adapter (port 3001)
npm run build:vinext   # build Worker bundle bằng Vinext
npm run start:vinext   # preview Worker bundle local
npm run deploy:vinext  # deploy bằng `cf` (cần đã login)
```

## Public API

Read-only API cho job đã `published`:

```bash
# Danh sách, mặc định 20 job, tối đa 100
curl -s 'http://localhost:3001/api/v1/jobs?limit=20'

# Tìm kiếm FTS (hỗ trợ tiếng Việt có dấu)
curl -s 'http://localhost:3001/api/v1/jobs?q=python'

# Lọc theo kỹ năng (comma-separated)
curl -s 'http://localhost:3001/api/v1/jobs?skills=React,TypeScript'

# Lọc theo ngày đăng (UTC, inclusive) + sắp xếp cũ nhất
curl -s 'http://localhost:3001/api/v1/jobs?date_from=2026-12-01&date_to=2026-12-31&sort=oldest'

# Chi tiết một job
curl -s 'http://localhost:3001/api/v1/jobs/<slug>'

# OpenAPI
curl -s 'http://localhost:3001/openapi.json'
```

Response list có `data` và `pagination.next_cursor`; mỗi job có `is_new` (true khi `published_at` trong 24h). Query không hợp lệ trả `400`; job không tồn tại/trạng thái không `published` trả `404`.

## Admin

- `/admin` liệt kê jobs (kể cả draft), cho sửa title/company/location/salary/description/skills/status/expires_at.
- Mỗi lần lưu ghi `admin_audit` (before/after JSON, actor).
- Mặc định `ADMIN_ENABLED=false` trong `cloudflare.config.ts`. Chỉ bật `true` **sau khi** đã bảo vệ `/admin` bằng Cloudflare Access (email/Google + MFA). Không deploy `/admin` công khai.
- `ADMIN_ACTOR` dùng để ghi audit; mặc định `admin`.

## Pipeline sync

- `scripts/sync-jobs.sql` đọc staging `posts` + `job_postings` + `labels`, upsert vào `jobs` và cập nhật `job_skills`.
- `scripts/enrich-jobs.sql` backfill `location_text`, `employment_type`, `seniority`, `work_model` từ `description_text`; chạy cho `published` và `draft`, giá trị đã biết được giữ.
- `scripts/review-drafts.sql` xuất danh sách draft kèm cột thiếu field để review trước khi publish.
- `scripts/enrich-draft-companies.sql` điền vài tên công ty rõ ràng từ title (NADAT, Chicilon, LPS Securities, Evotek, ITSOL, Marixa, Hemidi, Software Technology); vẫn cần review các trường mơ hồ.
- `scripts/sync-new-jobs.sql` chỉ insert `job_postings` chưa có trong `jobs` thành `draft`; không update job cũ, giữ nguyên dữ liệu đã enrich/curate.
- `scripts/publish-drafts.sql` publish 24 draft đã curated; loại 1 non-job và 1 duplicate; ghi `admin_audit`.
- `Sub - Preprocess/Label/Write D1` sau `Upsert Job` có `Publish Job` → `Sync Job Skills` → `Insert Job Skills`: job mới được upsert vào `jobs` với `status='published'` và skills được rebuild. N8n đã auto-publish job mới; draft cũ vẫn cần `publish-drafts.sql`/review.
- Job mới qua n8n được publish ngay; draft cũ vẫn cần `publish-drafts.sql`/review. Job `published/archived/expired` giữ trạng thái và `published_at`/`expires_at` đã có.
- Chạy lại nhiều lần không tạo trùng: upsert theo `source_post_id`, xoá lại `job_skills` của các job ảnh hưởng rồi insert.
- Local test:
  ```bash
  npm run sync:jobs:local
  npm run enrich:jobs:local
  ```
- Production: backup/export D1 trước, chạy `sync-jobs.sql` rồi `enrich-jobs.sql` bằng `wrangler`/`cf` sau khi review, kiểm tra `jobs`/`job_skills` và publish qua admin nếu cần. Hai script không tự publish.
- Production hiện có 56 job `published` và 2 job `draft`. 24 draft đã được publish curated; 2 draft còn lại là non-job và duplicate. N8n đã auto-publish job mới vào `jobs`; draft cũ chưa qua auto-publish.

## Test / security

- Smoke test (dev, port 3001):
  ```bash
  npm run smoke:local
  ```
- Built preview + security headers:
  ```bash
  npm run build:vinext
  npm run start:vinext -- --port 3002
  REQUIRE_SECURITY_HEADERS=1 BASE_URL=http://localhost:3002 npm run smoke:local
  ```
- `src/middleware.ts` đặt `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP, HSTS. Vinext dev không chạy middleware, nhưng build preview đã kiểm tra header.
- `/admin` mặc định 404; bật `ADMIN_ENABLED=true` chỉ sau khi bọc Cloudflare Access.
- `apply_url`/`source_url` chỉ nhận `http/https`; `javascript:` bị chặn ở `src/lib/jobs.ts`. Description render như text, không HTML; JSON-LD escape `<`.
- Rate limit và CSP còn để ở tầng edge/production (Cloudflare WAF/rate limiting); chưa bật trong repo.

## Deploy

Xem `DEPLOY.md` cho runbook preview/production, backup, rollback và checklist. Production đã deploy commit `4022240`; smoke production pass; chưa bật admin.

## Cloudflare / Vinext

Dự án dùng `vinext` để chạy Next.js App Router trên Cloudflare Workers. `cloudflare.config.ts` khai báo binding `DB` cho D1 `it-job-crawler` (id `28cf4ffa-8125-4808-85ac-416245773041`).

Đăng nhập Cloudflare CLI một lần, sau đó deploy preview/production:

```bash
npx cf login
npm run deploy:vinext
```

`npm run deploy:vinext` cần `cf` đã login. Nếu chưa có token/route/domain, hãy làm preview trước; không tự thay đổi production khi chưa backup/migration review.

## Structure

- `src/app/` — App Router: trang công khai, route handler/API.
- `src/app/jobs/` — trang danh sách công việc, filter bằng select cho địa điểm/loại việc/cấp độ/hình thức làm việc, lọc theo ngày đăng, sort mới/cũ, badge “Mới” và pagination.
- `src/app/globals.css` — style toàn cục/Tailwind.
- `public/` — static assets.
- `migrations/0001_jobs.sql` — schema chuẩn hoá `jobs`, `job_skills`, `admin_audit`, FTS5; seed 32 job hiện tại.
- `migrations/0002_publish_seed.sql` — một lần publish 32 job seed cho demo (30 ngày expiry), không chạy lại sau khi admin review.
- `src/app/jobs/[slug]/page.tsx` — trang chi tiết, metadata, JSON-LD `JobPosting`, 404.
- `src/app/robots.ts` — robots cho crawler.
- `cloudflare.config.ts` — binding D1 và asset handling.

## Next Steps

1. Đã tạo schema `jobs`, seed 32 job và publish 32 job seed cho demo (đều có expiry 30 ngày).
2. Đã có `/jobs` với tìm kiếm/filter theo ngày đăng/sort mới-cũ/badge “Mới”/pagination và `/jobs/[slug]` với metadata, JSON-LD `JobPosting`, 404, `robots.txt`.
3. Đã có sync idempotente + enrich metadata staging → `jobs` (location/loại việc/cấp độ/hình thức); còn sitemap sau khi chốt domain và bật `ADMIN_ENABLED=true` + Cloudflare Access để review/CRUD/publish/expire/admin audit.
4. Cung cấp API `/api/v1/jobs` cho BE, có lọc ngày đăng, sort latest/oldest, `is_new`, cursor pagination và OpenAPI 1.1 (đã deploy production, smoke pass).
5. Production đã deploy `4022240`; preview `t14` và production smoke pass. Admin còn tắt; còn sitemap/bật admin sau Cloudflare Access.
6. Đã sync 26 job mới, enrich metadata, publish 24 draft curated; 2 draft (non-job/duplicate) còn. N8n đã auto-publish job tiếp theo; 2 draft cũ vẫn cần curate.
