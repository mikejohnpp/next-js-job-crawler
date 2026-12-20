import Link from "next/link";
import { filterOptions, withCurrentOption } from "@/lib/job-filters";
import { listJobs, type JobListQuery, type JobListItem } from "@/lib/jobs";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Công việc IT",
  description:
    "Danh sách công việc IT đã được chuẩn hoá từ các nguồn đăng tuyển, hỗ trợ tìm kiếm và lọc.",
};

type SearchParams = Promise<{
  [key: string]: string | string[] | undefined;
}>;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isIsoDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function buildJobsHref(values: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === "") continue;
    params.set(key, String(value));
  }

  const query = params.toString();
  return query ? `/jobs?${query}` : "/jobs";
}

function JobCard({ job }: { job: JobListItem }) {
  return (
    <article className="rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">
            {job.role_category ?? "IT job"}
          </p>
          <h2 className="mt-2 text-lg font-semibold leading-7 text-balance">
            <Link
              href={`/jobs/${job.slug}`}
              className="transition-opacity hover:opacity-80"
            >
              {job.title}
            </Link>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {[job.company, job.location_text].filter(Boolean).join(" • ") ||
              "Chưa cập nhật company/location"}
          </p>
        </div>
        {job.is_remote === 1 && (
          <span className="shrink-0 rounded-full bg-[#ebf5ff] px-2.5 py-1 text-xs font-medium text-[#0068d6]">
            Remote
          </span>
        )}
        {job.is_new && (
          <span className="shrink-0 rounded-full bg-[#e8f5ec] px-2.5 py-1 text-xs font-medium text-[#166b3a]">
            Mới
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        {job.salary_text && (
          <span className="rounded-md border border-border bg-background px-2 py-1">
            {job.salary_text}
          </span>
        )}
        {job.employment_type && (
          <span className="rounded-md border border-border bg-background px-2 py-1">
            {job.employment_type}
          </span>
        )}
        {job.seniority && (
          <span className="rounded-md border border-border bg-background px-2 py-1">
            {job.seniority}
          </span>
        )}
        {job.work_model && (
          <span className="rounded-md border border-border bg-background px-2 py-1">
            {job.work_model}
          </span>
        )}
      </div>

      {job.skills.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {job.skills.slice(0, 12).map((skill) => (
            <li
              key={skill}
              className="rounded bg-background px-2 py-1 text-xs text-muted-foreground"
            >
              {skill}
            </li>
          ))}
          {job.skills.length > 12 && (
            <li className="px-1 py-1 text-xs text-muted-foreground">
              +{job.skills.length - 12}
            </li>
          )}
        </ul>
      )}
    </article>
  );
}

export default async function JobsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  const rawLimit = Number(firstValue(params.limit) ?? 20);
  const limit =
    Number.isInteger(rawLimit) && rawLimit >= 1 && rawLimit <= 100
      ? rawLimit
      : 20;
  const rawSort = firstValue(params.sort);
  const sort = rawSort === "oldest" ? "oldest" : "latest";
  const rawDateFrom = firstValue(params.date_from);
  const rawDateTo = firstValue(params.date_to);
  const dateFrom = isIsoDate(rawDateFrom) ? rawDateFrom : null;
  const dateTo = isIsoDate(rawDateTo) ? rawDateTo : null;

  const query: JobListQuery = {
    limit,
    cursor: firstValue(params.cursor) || null,
    q: firstValue(params.q) || null,
    skills: firstValue(params.skills) || null,
    location: firstValue(params.location) || null,
    employment_type: firstValue(params.employment_type) || null,
    seniority: firstValue(params.seniority) || null,
    work_model: firstValue(params.work_model) || null,
    date_from: dateFrom,
    date_to: dateTo,
    sort,
  };

  const locationOptions = withCurrentOption(filterOptions.location, query.location);
  const employmentTypeOptions = withCurrentOption(
    filterOptions.employment_type,
    query.employment_type,
  );
  const seniorityOptions = withCurrentOption(filterOptions.seniority, query.seniority);
  const workModelOptions = withCurrentOption(filterOptions.work_model, query.work_model);

  let result: Awaited<ReturnType<typeof listJobs>>;
  try {
    result = await listJobs(query);
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_CURSOR") {
      return (
        <main className="px-6 py-20">
          <div className="mx-auto max-w-3xl rounded-xl border border-border bg-surface p-6">
            <h1 className="text-xl font-semibold">Liên kết phân trang không hợp lệ</h1>
            <p className="mt-2 text-muted-foreground">
              Có thể cursor đã hết hạn hoặc job mới thay đổi kết quả. Hãy quay
              về danh sách và áp dụng filter lại.
            </p>
            <Link
              href="/jobs"
              className="mt-4 inline-flex h-10 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background"
            >
              Xem tất cả công việc
            </Link>
          </div>
        </main>
      );
    }

    throw error;
  }

  return (
    <main className="px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Job list
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Công việc IT
          </h1>
          <p className="mt-4 text-muted-foreground">
            Tìm kiếm theo từ khóa hoặc lọc theo kỹ năng, địa điểm, loại việc,
            ngày đăng và thứ tự xếp hạng. Chỉ hiển thị job đã được publish.
          </p>
        </div>

        <form
          action="/jobs"
          method="get"
          className="mt-8 rounded-xl border border-border bg-surface p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="sm:col-span-2 lg:col-span-2">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Từ khóa
              </span>
              <input
                name="q"
                defaultValue={query.q ?? ""}
                placeholder="Python, React, backend..."
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              />
            </label>

            <label className="lg:col-span-1">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Kỹ năng (comma-separated)
              </span>
              <input
                name="skills"
                defaultValue={query.skills ?? ""}
                placeholder="React,SQL"
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              />
            </label>

            <label className="lg:col-span-1">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Địa điểm
              </span>
              <select
                name="location"
                defaultValue={query.location ?? ""}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              >
                <option value="">Tất cả</option>
                {locationOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Loại việc
              </span>
              <select
                name="employment_type"
                defaultValue={query.employment_type ?? ""}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              >
                <option value="">Tất cả</option>
                {employmentTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Cấp độ
              </span>
              <select
                name="seniority"
                defaultValue={query.seniority ?? ""}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              >
                <option value="">Tất cả</option>
                {seniorityOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Hình thức làm việc
              </span>
              <select
                name="work_model"
                defaultValue={query.work_model ?? ""}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              >
                <option value="">Tất cả</option>
                {workModelOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Số kết quả
              </span>
              <select
                name="limit"
                defaultValue={String(query.limit)}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
            </label>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Ngày đăng từ
              </span>
              <input
                type="date"
                name="date_from"
                defaultValue={query.date_from ?? ""}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              />
            </label>

            <label>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Ngày đăng đến
              </span>
              <input
                type="date"
                name="date_to"
                defaultValue={query.date_to ?? ""}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              />
            </label>

            <label>
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Sắp xếp
              </span>
              <select
                name="sort"
                defaultValue={query.sort ?? "latest"}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              >
                <option value="latest">Mới nhất</option>
                <option value="oldest">Cũ nhất</option>
              </select>
            </label>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background"
            >
              Áp dụng
            </button>
            <Link
              href="/jobs"
              className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium"
            >
              Xoá filter
            </Link>
          </div>
        </form>

        <div className="mt-8">
          {result.items.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface p-8 text-center">
              <h2 className="text-lg font-semibold">Chưa có job nào khớp</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Thử đổi từ khóa, bỏ bớt filter hoặc kiểm tra lại kỹ năng/địa điểm.
              </p>
              <Link
                href="/jobs"
                className="mt-4 inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium"
              >
                Xoá tất cả filter
              </Link>
            </div>
          ) : (
            <>
              <div className="grid gap-4">
                {result.items.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>

              <div className="mt-6 flex items-center justify-between gap-4">
                <p className="text-sm text-muted-foreground">
                  Hiển thị {result.items.length} job
                </p>
                {result.nextCursor && (
                  <Link
                    href={buildJobsHref({
                      q: query.q ?? undefined,
                      skills: query.skills ?? undefined,
                      location: query.location ?? undefined,
                      employment_type: query.employment_type ?? undefined,
                      seniority: query.seniority ?? undefined,
                      work_model: query.work_model ?? undefined,
                      date_from: query.date_from ?? undefined,
                      date_to: query.date_to ?? undefined,
                      sort: query.sort ?? "latest",
                      limit: query.limit,
                      cursor: result.nextCursor,
                    })}
                    className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium"
                  >
                    Xem thêm
                  </Link>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}