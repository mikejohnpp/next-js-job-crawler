# Next.js Job Crawler

Web ứng dụng để xem, tìm kiếm và quản trị công việc IT. Dự án dùng Next.js App Router, TypeScript và Tailwind CSS; dữ liệu công việc sẽ được lưu trong Cloudflare D1 và cung cấp qua API.

Xem [PLAN.md](./PLAN.md) cho kế hoạch chi tiết từ schema, API, admin đến deploy Cloudflare, kèm quy ước nhánh/commit và Definition of Done.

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
npm run dev      # chạy development server
npm run build    # build production
npm start        # chạy production build
npm run lint     # chạy ESLint
```

## Structure

- `src/app/` — App Router: trang công khai, route handler/API.
- `src/app/jobs/` — trang danh sách công việc (đang là khung ban đầu).
- `src/app/globals.css` — style toàn cục/Tailwind.
- `public/` — static assets.

## Next Steps

1. Kết nối Cloudflare D1 bằng binding `DB` trong Wrangler.
2. Thêm bảng `jobs` (và `job_skills`, `admin_audit` nếu cần) và migrate dữ liệu hiện tại.
3. Nối trang `/jobs` và `/jobs/[slug]` với D1; thêm tìm kiếm/filter/pagination.
4. Thêm `/admin` bảo vệ bằng Cloudflare Access; CRUD, review label, publish job, audit log.
5. Cung cấp API `/api/v1/jobs` cho BE, với cursor pagination và OpenAPI.

## Notes

- Không commit secret/.env vào Git.
- Chưa có kết nối D1 trong project này; pipeline n8n hiện vẫn ghi trực tiếp vào D1.
- Build được kiểm tra thành công với Next.js 16.5.3 / React 19.3.1.
