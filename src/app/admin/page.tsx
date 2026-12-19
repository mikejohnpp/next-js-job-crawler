import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminEnabled } from "@/lib/admin";
import { listAdminJobs } from "@/lib/jobs";

export const dynamic = "force-dynamic";

const statusStyles: Record<string, string> = {
  published: "bg-[#ebf5ff] text-[#0068d6]",
  draft: "bg-[#fff4e6] text-[#8a4b00]",
  archived: "bg-surface text-muted-foreground",
  expired: "bg-[#ffecec] text-[#b42318]",
};

export default async function AdminPage() {
  if (!(await isAdminEnabled())) {
    notFound();
  }

  const jobs = await listAdminJobs();

  return (
    <section className="rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold">Jobs</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {jobs.length} total • review, publish, edit và audit.
          </p>
        </div>
        <Link
          href="/admin/audit"
          className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium"
        >
          Xem audit
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-background/60 text-xs uppercase tracking-[0.12em] text-muted-foreground">
            <tr>
              <th className="px-5 py-3 font-medium">Job</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Published</th>
              <th className="px-5 py-3 font-medium">Expires</th>
              <th className="px-5 py-3 font-medium">Quality</th>
              <th className="px-5 py-3 font-medium">Quản lý</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id} className="border-t border-border">
                <td className="px-5 py-4">
                  <p className="font-medium">{job.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {job.company ?? "Chưa có company"} •{" "}
                    {job.location_text ?? "Chưa có location"}
                  </p>
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      statusStyles[job.status] ?? "bg-surface text-muted-foreground"
                    }`}
                  >
                    {job.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-muted-foreground">
                  {job.published_at ?? "—"}
                </td>
                <td className="px-5 py-4 text-muted-foreground">
                  {job.expires_at ?? "—"}
                </td>
                <td className="px-5 py-4 text-muted-foreground">
                  {job.quality_score ?? 0}
                </td>
                <td className="px-5 py-4">
                  <Link
                    href={`/admin/jobs/${job.slug}`}
                    className="text-accent hover:opacity-80"
                  >
                    Sửa
                  </Link>
                  {job.status === "published" && (
                    <>
                      {" • "}
                      <Link
                        href={`/jobs/${job.slug}`}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        Public
                      </Link>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}