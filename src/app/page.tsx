import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center px-6 py-20">
      <div className="mx-auto w-full max-w-5xl">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
          IT Job Crawler
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-balance sm:text-5xl">
          Tìm việc IT nhanh hơn, từ dữ liệu đăng bài được chuẩn hoá.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
          Ứng dụng Next.js này sẽ hiển thị danh sách công việc, hỗ trợ tìm kiếm
          và filter. Dữ liệu công việc sẽ được lưu trong Cloudflare D1 và
          cung cấp qua API.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/jobs"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90"
          >
            Xem công việc
          </Link>
          <a
            href="https://nextjs.org/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-5 text-sm font-medium text-foreground transition-colors hover:bg-surface"
          >
            Tài liệu Next.js
          </a>
        </div>
        <p className="mt-10 text-sm text-muted-foreground">
          Đang ở bước khởi tạo project; admin và kết nối D1 sẽ thêm sau.
        </p>
      </div>
    </main>
  );
}