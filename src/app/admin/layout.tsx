import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminEnabled } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  if (!(await isAdminEnabled())) {
    notFound();
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">
              Internal
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Admin</h1>
          </div>
          <nav className="flex flex-wrap gap-3 text-sm">
            <Link href="/admin" className="text-muted-foreground hover:text-foreground">
              Jobs
            </Link>
            <Link href="/admin/audit" className="text-muted-foreground hover:text-foreground">
              Audit
            </Link>
            <Link href="/jobs" className="text-muted-foreground hover:text-foreground">
              Public site
            </Link>
          </nav>
        </div>
        {children}
      </div>
    </main>
  );
}