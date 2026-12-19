import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getJobBySlug } from "@/lib/jobs";

export const dynamic = "force-dynamic";

type JobPageProps = {
  params: Promise<{ slug: string }>;
};

function employmentType(value: string | null): string | undefined {
  switch (value) {
    case "full_time":
      return "FULL_TIME";
    case "part_time":
      return "PART_TIME";
    case "contract":
      return "CONTRACTOR";
    case "temporary":
      return "TEMPORARY";
    case "internship":
      return "INTERN";
    case "apprentice":
      return "APPRENDICE";
    case "seasonal":
      return "SEASONAL";
    default:
      return undefined;
  }
}

function salaryUnit(period: string | null): string | undefined {
  switch (period) {
    case "month":
      return "MONTH";
    case "year":
      return "YEAR";
    case "week":
      return "WEEK";
    case "day":
      return "DAY";
    case "hour":
      return "HOUR";
    default:
      return undefined;
  }
}

function jobPostingJsonLd(job: Awaited<ReturnType<typeof getJobBySlug>>) {
  if (!job) return null;

  const baseSalary =
    job.salary_min !== null && job.salary_max !== null
      ? {
          "@type": "QuantitativeValue" as const,
          value: {
            "@type": "QuantitativeValue" as const,
            value: job.salary_min,
            unitText: salaryUnit(job.salary_period),
          },
          currency: job.salary_currency ?? undefined,
        }
      : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description_text ?? job.title,
    datePosted: job.published_at ?? job.source_published_at ?? undefined,
    validThrough:
      job.expires_at ?? job.published_at ?? new Date().toISOString(),
    employmentType: employmentType(job.employment_type),
    ...(job.company
      ? {
          hiringOrganization: {
            "@type": "Organization",
            name: job.company,
          },
        }
      : {}),
    ...(job.location_text
      ? {
          jobLocation: {
            "@type": "Place",
            name: job.location_text,
          },
        }
      : {}),
    ...(baseSalary ? { baseSalary } : {}),
  };
}

export async function generateMetadata({
  params,
}: JobPageProps): Promise<Metadata> {
  const { slug } = await params;
  const job = await getJobBySlug(slug);

  if (!job) {
    return {
      title: "Không tìm thấy công việc",
      description: "Công việc không tồn tại hoặc chưa được publish.",
    };
  }

  const description =
    job.salary_text ??
    job.description_text ??
    job.title;

  return {
    title: job.title,
    description: description.slice(0, 160),
    alternates: {
      canonical: `/jobs/${job.slug}`,
    },
    openGraph: {
      type: "website",
      title: job.title,
      description: description.slice(0, 160),
    },
  };
}

export default async function JobPage({ params }: JobPageProps) {
  const { slug } = await params;
  const job = await getJobBySlug(slug);

  if (!job) {
    notFound();
  }

  const jsonLd = jobPostingJsonLd(job);
  const description = job.description_text ?? "Chưa có mô tả.";

  return (
    <main className="px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/jobs"
          className="text-sm font-medium text-accent hover:opacity-80"
        >
          ← Quay lại danh sách
        </Link>

        <article className="mt-6 rounded-xl border border-border bg-surface p-6 sm:p-8">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">
            {job.role_category ?? "IT job"}
          </p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl">
            {job.title}
          </h1>
          <p className="mt-3 text-muted-foreground">
            {[job.company, job.location_text].filter(Boolean).join(" • ") ||
              "Chưa cập nhật company/location"}
          </p>

          <div className="mt-5 flex flex-wrap gap-2 text-xs">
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
            {job.is_remote === 1 && (
              <span className="rounded-md border border-border bg-background px-2 py-1">
                Remote
              </span>
            )}
          </div>

          {job.skills.length > 0 && (
            <>
              <h2 className="mt-8 text-lg font-semibold">Kỹ năng</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-md border border-border bg-background px-2.5 py-1 text-sm"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </>
          )}

          <h2 className="mt-8 text-lg font-semibold">Mô tả</h2>
          <p className="mt-3 whitespace-pre-line leading-7 text-muted-foreground">
            {description}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            {job.apply_url ? (
              <a
                href={job.apply_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center rounded-lg bg-foreground px-5 text-sm font-medium text-background"
              >
                Ứng tuyển
              </a>
            ) : (
              <span className="inline-flex h-11 items-center rounded-lg border border-border px-5 text-sm text-muted-foreground">
                Chưa có link đăng ký
              </span>
            )}
            {job.source_url && (
              <a
                href={job.source_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center rounded-lg border border-border px-5 text-sm font-medium"
              >
                Xem bài gốc
              </a>
            )}
          </div>

          <dl className="mt-8 grid gap-3 border-t border-border pt-6 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Ngày đăng</dt>
              <dd className="mt-1">
                {job.published_at ?? job.source_published_at ?? "Không rõ"}
              </dd>
            </div>
            {job.expires_at && (
              <div>
                <dt className="text-muted-foreground">Đăng đến</dt>
                <dd className="mt-1">{job.expires_at}</dd>
              </div>
            )}
          </dl>
        </article>
      </div>

      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
    </main>
  );
}