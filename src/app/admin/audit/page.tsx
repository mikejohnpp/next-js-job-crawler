import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminEnabled } from "@/lib/admin";
import { listAdminAudit } from "@/lib/jobs";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  if (!(await isAdminEnabled())) {
    notFound();
  }

  const events = await listAdminAudit(50);

  return (
    <section className="rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Audit log</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Các thao tác admin gần đây (tối đa 50).
          </p>
        </div>
        <Link href="/admin" className="text-sm text-accent hover:opacity-80">
          ← Jobs
        </Link>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
            <tr>
              <th className="py-2 pr-4 font-medium">Time</th>
              <th className="py-2 pr-4 font-medium">Actor</th>
              <th className="py-2 pr-4 font-medium">Action</th>
              <th className="py-2 pr-4 font-medium">Entity</th>
              <th className="py-2 font-medium">ID</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-muted-foreground">
                  Chưa có audit log.
                </td>
              </tr>
            ) : (
              events.map((event) => (
                <tr key={event.id} className="border-t border-border">
                  <td className="py-3 pr-4 text-muted-foreground">
                    {event.created_at}
                  </td>
                  <td className="py-3 pr-4">{event.actor}</td>
                  <td className="py-3 pr-4">{event.action}</td>
                  <td className="py-3 pr-4 text-muted-foreground">
                    {event.entity_type}
                  </td>
                  <td className="py-3 font-mono text-xs text-muted-foreground">
                    {event.entity_id}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}