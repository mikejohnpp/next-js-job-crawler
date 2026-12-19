# Kế hoạch xây dựng web job IT (Next.js + Cloudflare)

## Mục tiêu

- Web công khai để **xem, tìm kiếm và lọc công việc IT**.
- Trang chi tiết job tốt cho SEO, có structured data `JobPosting`.
- Trang **admin** để review, merge, sửa, publish, expire job và ghi audit.
- API `/api/v1/*` cho backend/BE, không nối trực tiếp D1 từ client.
- Triển khai trên **Cloudflare Workers + D1**, preview trước production.

## Bối cảnh hiện tại

- Next.js App Router, TypeScript, Tailwind, ESLint: `~/Projects/next-js-job-crawler`.
- D1: `it-job-crawler` (`28cf4ffa-8125-4808-85ac-416245773041`).
- Dữ liệu tham chiếu: `raw_posts=34`, `posts=34`, `job_postings=32`, `labels=204`.
- Pipeline n8n đã scrape và ghi D1; chưa có bảng `jobs` chuẩn hoá hay Worker/API công khai.
- Remote git hiện tại: `git@personal:mikejohnpp/next-js-job-crawler.git`.

## Nguyên tắc

1. **Server Components mặc định.** Chỉ dùng `"use client"` cho filter/form/state. Không đưa D1 binding, secret hay credential vào client.
2. **Dùng bảng `jobs` chuẩn hoá** cho job đã publish; không fan-out join staging tables mỗi request. n8n nên ghi/sync sang `jobs`, hoặc có step sync idempotente.
3. **Preview trước production.** Không ghi dữ liệu production từ preview nếu không cần; ưu tiên preview DB read-only hoặc DB riêng.
4. **Mỗi task một nhánh ngắn, commit logic, build/lint/test, push.** Merge sau khi kiểm tra. Không force-push, không commit `.env`/`node_modules`/`.next`.
5. **Next trên Cloudflare:** thử hướng dẫn hiện tại (vinext nếu phù hợp; OpenNext cho app cũ/giới hạn). Vinext đang beta; phải compatibility check, pin version, test preview. Nếu không ổn, fallback rõ ràng.

## Quy ước task/commit

- Nhánh: `task/<nn>-<slug>`, ví dụ `task/01-jobs-schema`.
- Commit: conventional commits, ví dụ `feat(d1): add canonical jobs schema`.
- Mỗi task: 1–3 commit logic; cuối task chạy `npm run lint`, `npm run build`, kiểm tra route bằng production server; `git status` sạch; push nhánh; merge vào `master` và push `master`.
- Definition of Done: code hoạt động, test/check pass, commit/push xong, không có secret, README/runbook cập nhật nếu cần.

## Các task

### T0 — Baseline và governance

- Kiểm tra repo/remote/git identity, `git ls-remote`, trạng thái working tree.
- Thêm `PLAN.md` này và quy ước nhánh/commit.
- Chốt phạm vi: công khai, admin nội bộ, API cho BE; dữ liệu 32 job hiện tại.
- Accept: repo sạch, `PLAN.md` commit/push.

### T1 — Schema và dữ liệu chuẩn hoá

- Kiểm tra lại schema D1 bằng read-only `sqlite_master`; export/backup trước khi migration.
- Thiết kế:
  - `jobs`: id/slug ổn định, `source_post_id`, title, company, location, salary min/max/currency/period, description/requirements, apply/source URL, status (`draft/published/archived/expired`), `published_at`, `expires_at`, quality/spam flags.
  - `job_skills`: quan hệ job–skill.
  - `admin_audit`: ai/thời điểm/hành động/before-after.
  - FTS5 cho title/company/location/summary/skills, `unicode61 remove_diacritics 2`; cân nhắc trigram nếu cần substring.
- Index: `(status, published_at DESC, id DESC)`; partial index cho published; cursor pagination.
- Migrate 32 job hiện tại; idempotent upsert; dedupe/merge; mặc định expiry nếu nguồn không có; không tự bịa giá trị.
- Accept: counts đúng, sample đọc được, migration reversible/restore được, duplicate run không tạo bản trùng.
- Commit: `feat(d1): add canonical jobs schema and migration`.

### T2 — Adapter Cloudflare và preview

- Chọn adapter qua compatibility check (vinext/OpenNext), pin version; cấu hình Workers + D1 binding trong Wrangler.
- Chạy `npm run build`, preview deploy; kiểm tra binding không lộ ở client.
- Accept: preview URL trả 200; build production; không secret trong repo; rollback plan.
- Commit: `build(cf): configure Next.js on Workers with D1 binding`.

### T3 — API đọc công khai

- `GET /api/v1/jobs`: filter, `limit` (default 20, max 100), cursor; `GET /api/v1/jobs/[slug]`.
- Validate query/body bằng Zod; lỗi JSON nhất quán; cache/headers phù hợp; OpenAPI.
- Chỉ đọc `jobs` đã publish; không expose dữ liệu nội bộ/qualidade không phù hợp.
- Accept: `curl` pagination/filter/slug; invalid query trả 400; không N+1; BE dùng API.
- Commit: `feat(api): add public jobs API with cursor pagination`.

### T4 — Trang danh sách, tìm kiếm và filter

- `/jobs` server component; đọc query params; FTS5 + filter theo kỹ năng/vị trí/địa điểm/loại việc; pagination bằng cursor.
- Empty/loading/error state; URL shareable; metadata.
- Test tiếng Việt có dấu, từ khóa nhiều từ, filter kết hợp, phân trang.
- Accept: tìm đúng, không quét toàn bảng bằng `LIKE '%...%'`; performance ổn với dữ liệu hiện tại.
- Commit: `feat(jobs): add public list with search/filter/pagination`.

### T5 — Trang chi tiết, SEO và structured data

- `/jobs/[slug]` server-rendered; 404 khi không có/không publish; canonical, metadata.
- JSON-LD `JobPosting` chỉ trên trang chi tiết; `validThrough`, `baseSalary`, `employmentType`, `hiringOrganization`, `jobLocation` nếu có dữ liệu; validate Rich Results.
- Sitemap/robots; internal links.
- Accept: URL trực tiếp hiển thị nội dung, không có dữ liệu sai/HTML thô; structured data valid.
- Commit: `feat(jobs): add detail page, SEO and JobPosting structured data`.

### T6 — Admin và phân quyền

- Bảo vệ `/admin` bằng Cloudflare Access (email/Google + MFA, policy/group) cho admin nội bộ.
- Dashboard: review queue, xem job gốc, edit/merge, publish/unpublish/expire, label/skill, audit.
- Server actions/route handlers + Zod; không client DB; RBAC nếu sau này có employer/applicant.
- Accept: người ngoài không vào `/admin`; thao tác được audit; validation chặn dữ liệu sai; test preview.
- Commit: `feat(admin): add review/CRUD behind Cloudflare Access`.

### T7 — Tích hợp pipeline n8n

- n8n ghi `jobs` hoặc sync idempotente sau upsert; dedupe, labels/skills, quality flags, run stats, retry/monitor.
- Accept: lần chạy mới tạo/cập nhật đúng; chạy lại không trùng; log lỗi; web đọc được job mới.
- Commit: `feat(pipeline): sync n8n to canonical jobs`.

### T8 — Kiểm thử, bảo mật và hiệu năng

- Unit/integration cho API/schema/search; D1 local/test; production build; production HTTP checks.
- Security headers/CSP, sanitize HTML từ nguồn, rate limit API, admin Access, không lộ secret.
- Accessibility, responsive, mobile; SEO/JSON-LD; monitor D1/Workers errors và hạn mức.
- Accept: checklist pass, không có dữ liệu nhạy cảm, rollback plan.
- Commit: `test: add integration/QA checks` và `chore: add security/operational hardening`.

### T9 — Deploy production và vận hành

- Chốt domain/subdomain (hoặc dùng `*.workers.dev` trước); DNS/route; production D1 binding.
- Backup/export, apply migration production, deploy preview → production, smoke test `/`, `/jobs`, `/jobs/[slug]`, API, admin Access.
- Theo dõi logs/errors/quota; cron/backup; runbook rollback.
- Accept: production URL hoạt động; API/pages/admin đúng; metrics/logs; rollback đã biết.
- Commit: `chore(deploy): production configuration and runbook`.

### T10 — Tài liệu và handoff

- README/runbook: cài đặt, biến/binding, migration, deploy, admin, troubleshooting.
- Mô tả luồng n8n → D1 → API → web; giới hạn D1/free plan; testing.
- Accept: người khác có thể chạy/deploy theo tài liệu.
- Commit: `docs: add deployment and operations runbook`.

## Thứ tự đề xuất

`T0 → T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8 → T9 → T10`

Có thể ghép T3–T5 nếu cần demo nhanh, nhưng vẫn kiểm tra riêng từng phần. Không làm T9 production trước khi T1/T2/T6/T8 đạt DoD.

## Câu quyết định cần chốt trước khi bắt đầu

1. Domain: dùng `*.workers.dev` cho preview/production trước, hay có domain/subdomain riêng?
2. Adapter: ưu tiên vinext (hướng Cloudflare cho app mới, beta) hay OpenNext? Đề xuất: chạy compatibility check, ưu tiên vinext nếu ổn; fallback OpenNext.
3. Pipeline: n8n ghi thẳng `jobs`, hay thêm step sync idempotente? Đề xuất: n8n ghi `jobs` hoặc sync rõ ràng, không để web join staging.
