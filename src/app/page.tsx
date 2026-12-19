import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-zinc-900">
      <div className="mx-auto flex min-h-[80vh] max-w-5xl flex-col justify-center px-6 py-20">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-600">
          IT Job Crawler
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Tìm việc IT nhanh hơn, từ dữ liệu đăng bài được chuẩn hoá.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-600">
          Ứng dụng Next.js này sẽ hiển thị danh sách công việc, hỗ trợ tìm kiếm
          và filter. Dữ liệu công việc sẽ được lưu trong Cloudflare D1 và
          cung cấp qua API.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/jobs"
            className="inline-flex h-11 items-center justify-center rounded-full bg-zinc-900 px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-700"
          >
            Xem công việc
          </Link>
          <a
            href="https://nextjs.org/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-300 px-5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50"
          >
            Tài liệu Next.js
          </a>
        </div>
        <p className="mt-10 text-sm text-zinc-500">
          Đang ở bước khởi tạo project; admin và kết nối D1 sẽ thêm sau.
        </p>
      </div>
    </main>
  );
}
