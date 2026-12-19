import Link from "next/link";

export default function NotFound() {
  return (
    <main className="px-6 py-20">
      <div className="mx-auto max-w-xl rounded-xl border border-border bg-surface p-8 text-center">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
          404
        </p>
        <h1 className="mt-3 text-2xl font-semibold">
          Không tìm thấy công việc
        </h1>
        <p className="mt-3 text-muted-foreground">
          Link có thể đã hết hạn, job đã bị gỡ, hoặc slug không đúng.
        </p>
        <Link
          href="/jobs"
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background"
        >
          Xem công việc
        </Link>
      </div>
    </main>
  );
}