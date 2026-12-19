export default function JobsPage() {
  return (
    <main className="px-6 py-20">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
          Job list
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Danh sách công việc
        </h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          Trang này sẽ đọc dữ liệu từ Cloudflare D1 sau khi kết nối binding.
          Hiện tại đây là khung bắt đầu cho danh sách, filter và trang chi tiết.
        </p>

        <div className="mt-8 rounded-xl border border-border bg-surface p-6">
          <p className="font-medium">Sắp tới</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>Tìm kiếm theo từ khóa</li>
            <li>Filter theo kỹ năng, địa điểm, loại việc</li>
            <li>Trang chi tiết job</li>
          </ul>
        </div>
      </div>
    </main>
  );
}