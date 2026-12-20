# Deploy runbook

Trạng thái hiện tại: code build/local smoke đã pass, nhưng **chưa deploy** và **chưa apply migration `jobs` lên production D1`. Trước khi deploy production cần backup, review migration, preview/test và xác nhận của người dùng.

## 1. Backup trước khi đổi production

- Export D1 `it-job-crawler` (dashboard/MCP hoặc `cf d1 export`) và lưu ra ngoài repo.
- Kiểm tra backup có đủ bảng `posts`, `job_postings`, `labels`, `jobs` (nếu đã apply) và số dòng khớp.
- Không commit backup/DB/secret.

## 2. Preview (không production)

```bash
npm ci
npm run lint
npm run build
npm run build:vinext
```

Đăng nhập Cloudflare:

- Ưu tiên `npx cf login` trên máy của bạn, hoặc
- Dùng temporary account theo hướng dẫn của `cf` (deploy tạm ~60 phút, cần claim trước khi hết hạn).

Deploy preview (Worker Preview, không promote production):

```bash
npx vinext-cloudflare previews deploy --preview-name t6-preview
```

Lệnh này in ra preview URL, ví dụ:

```text
https://t6-preview-next-js-job-crawler.tahoangphuc1901.workers.dev
```

Nếu cần preview khác, đổi `--preview-name`. `npm run deploy:vinext` là deploy production; không dùng cho preview lần đầu.

Khi có URL preview, kiểm tra:

- `/`, `/jobs`, `/jobs/<slug>` trả 200.
- `/api/v1/jobs` trả 200 và có `data`/`pagination`; `/api/v1/jobs?limit=0` trả 400.
- `/robots.txt`, `/openapi.json` trả 200.
- `/admin` trả 404 khi `ADMIN_ENABLED=false`.
- Security headers trên build preview: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`.

Lưu ý binding hiện trỏ D1 production. Preview chỉ nên đọc; không chạy sync/write admin từ preview. Nếu cần môi trường tách biệt, tạo D1 riêng và đổi binding trước khi preview.

## 3. Production

1. Backup D1 (mục 1).
2. Apply migration `0001_jobs.sql` nếu chưa có bảng `jobs`; `0002_publish_seed.sql` **chỉ** dùng cho seed/demo, không chạy lại sau khi admin đã review (nó sẽ republish draft).
3. Chạy `scripts/sync-jobs.sql` trên production sau khi backup; kiểm tra `jobs`/`job_skills`, job mới là `draft`.
4. Chạy `scripts/enrich-jobs.sql` để backfill location/loại việc/cấp độ/hình thức từ `description_text`; giữ giá trị đã biết, chỉ sửa job `published`.
5. Bật Cloudflare Access cho `/admin` (email/Google + MFA) trước khi bật `ADMIN_ENABLED=true` trong `cloudflare.config.ts`. Không expose admin công khai.
6. Deploy production, chạy smoke trên domain chính thức, kiểm tra API/detail/robots/openapi/admin.
7. Theo dõi logs/errors/quota; đặt backup/cron nếu cần.

Với preview/production chưa có domain: dùng `*.workers.dev` tạm, rồi mới trỏ domain/subdomain khi chốt.

## 3b. Preview đã smoke (2026-12-20)

- Preview mới: `https://t12-preview-next-js-job-crawler.tahoangphuc1901.workers.dev`
- `/jobs` dùng select cho Địa điểm, Loại việc, Cấp độ, Hình thức làm việc; `Cấp độ` có Intern/Junior/Mid-level/Senior/Lead/Manager/Không rõ.
- Data đã enrich: Hanoi 12, Ho Chi Minh City 4, Bac Ninh 3, remote 1, chưa rõ 12.
- Smoke preview: API 32 jobs, `/jobs` 200, `/admin` 404, security headers pass.
- Preview trước: `https://t11-preview-next-js-job-crawler.tahoangphuc1901.workers.dev`
- Đây là Preview, chưa promote production.

## 4. Rollback

- Dữ liệu: restore export D1 đã backup (sau khi kiểm tra schema/time).
- Code: deploy lại build/commit trước; kiểm tra binding và smoke.
- Nếu `ADMIN_ENABLED` bị bật sai: tắt về `false` ngay, kiểm tra Access/log.

## 5. Checklist trước production

- [ ] Backup D1 và đã verify.
- [ ] Migration review, không có `BEGIN/COMMIT` không tương thích batch.
- [ ] Preview smoke pass, headers đúng, admin 404.
- [ ] `ADMIN_ENABLED=false` cho đến khi có Access.
- [ ] Không secret/token/key trong repo/commit/URL.
- [ ] Xác nhận của người dùng trước production.

## 6. Troubleshooting

- `/admin` trả 404: thường là `ADMIN_ENABLED=false` hoặc chưa bật Access. Đây là trạng thái mặc định an toàn.
- API trả 500: kiểm tra binding `DB`, migration `0001_jobs.sql` đã apply, và bảng `jobs`/`job_skills` tồn tại.
- `sync:jobs:local` trả 0 row: kiểm tra staging `posts`/`job_postings` có `is_job=1` và `is_spam=0`, và cột `summary` là JSON array.
- Build warning middleware deprecated: `middleware` vẫn chạy trong build preview; Next 16 khuyến nghị `proxy` về sau.
- Vinext dev không chạy middleware, nên test security header bằng build preview (`start:vinext` + `REQUIRE_SECURITY_HEADERS=1`), không dựa vào `dev:vinext`.
- Local D1 có dữ liệu test `post-1/post-2/post-3`; production dùng dữ liệu thật, đừng copy local state lên production.

## 7. Giới hạn vận hành

- D1/Workers free plan có hạn mức đọc/ghi/thời gian theo bảng hiện hành; theo dõi dashboard và tránh burst.
- Preview dùng D1 production nên chỉ đọc; không chạy sync/write từ preview.
- Admin là công cụ nội bộ; bật `ADMIN_ENABLED=true` chỉ sau Cloudflare Access và MFA.