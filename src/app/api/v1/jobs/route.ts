import { NextResponse } from "next/server";
import { listJobs } from "@/lib/jobs";
import { listJobsQuerySchema } from "@/lib/api-schema";

export const dynamic = "force-dynamic";

const jsonHeaders = {
  "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
  "Content-Type": "application/json; charset=utf-8",
};

const noStoreHeaders = {
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const raw = {
    limit: url.searchParams.get("limit") ?? undefined,
    cursor: url.searchParams.get("cursor") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
    skills: url.searchParams.get("skills") ?? undefined,
    location: url.searchParams.get("location") ?? undefined,
    employment_type: url.searchParams.get("employment_type") ?? undefined,
    seniority: url.searchParams.get("seniority") ?? undefined,
    work_model: url.searchParams.get("work_model") ?? undefined,
    date_from: url.searchParams.get("date_from") ?? undefined,
    date_to: url.searchParams.get("date_to") ?? undefined,
    sort: url.searchParams.get("sort") ?? undefined,
  };

  const parsed = listJobsQuerySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "invalid_query",
        message: "Invalid query parameters.",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400, headers: noStoreHeaders },
    );
  }

  try {
    const { items, nextCursor } = await listJobs(parsed.data);
    return NextResponse.json(
      {
        data: items,
        pagination: {
          limit: parsed.data.limit,
          next_cursor: nextCursor,
        },
      },
      { status: 200, headers: jsonHeaders },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_CURSOR") {
      return NextResponse.json(
        {
          error: "invalid_cursor",
          message: "The pagination cursor is invalid or expired.",
        },
        { status: 400, headers: noStoreHeaders },
      );
    }

    console.error("GET /api/v1/jobs failed", error);
    return NextResponse.json(
      {
        error: "internal_error",
        message: "Could not load jobs.",
      },
      { status: 500, headers: noStoreHeaders },
    );
  }
}