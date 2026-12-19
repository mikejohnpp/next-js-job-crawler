import { notFound } from "next/navigation";
import { isAdminEnabled } from "@/lib/admin";
import { getAdminJobBySlug } from "@/lib/jobs";
import { JobForm } from "./job-form";

export const dynamic = "force-dynamic";

export default async function AdminJobPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!(await isAdminEnabled())) {
    notFound();
  }

  const { slug } = await params;
  const job = await getAdminJobBySlug(slug);

  if (!job) {
    notFound();
  }

  return (
    <section>
      <div className="mb-4">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Edit job
        </p>
        <h2 className="mt-1 text-xl font-semibold">{job.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Status: {job.status} • ID: {job.id}
        </p>
      </div>
      <JobForm job={job} />
    </section>
  );
}