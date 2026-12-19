import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <Link
          href="/"
          className="text-sm font-semibold tracking-tight text-foreground"
        >
          IT Job Crawler
        </Link>
        <nav
          className="flex items-center gap-4 sm:gap-6"
          aria-label="Điều hướng chính"
        >
          <Link
            href="/jobs"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Công việc
          </Link>
          <span className="rounded-full bg-[#ebf5ff] px-2.5 py-1 text-xs font-medium text-[#0068d6]">
            Beta
          </span>
        </nav>
      </div>
    </header>
  );
}