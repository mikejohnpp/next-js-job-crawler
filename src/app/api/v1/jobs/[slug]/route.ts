import { NextResponse } from "next/server";
import { getJobBySlug } from "@/lib/jobs";
import { jobSlugSchema } from "@/lib/api-schema";

export const dynamic = "force-dynamic";

const jsonHeaders = {
  "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
  "Content-Type": "application/json; charset=utf-8",
};

const noStoreHeaders = {
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const parsed = jobSlugSchema.safeParse(slug);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "not_found",
        message: "Job not found.",
      },
      { status: 404, headers: noStoreHeaders },
    );
  }

  try {
    const job = await getJobBySlug(parsed.data);
    if (!job) {
      return NextResponse.json(
        {
          error: "not_found",
          message: "Job not found.",
        },
        { status: 404, headers: noStoreHeaders },
      );
    }

    return NextResponse.json({ data: job }, { status: 200, headers: jsonHeaders });
  } catch (error) {
    console.error("GET /api/v1/jobs/[slug] failed", error);
    return NextResponse.json(
      {
        error: "internal_error",
        message: "Could not load job.",
      },
      { status: 500, headers: noStoreHeaders },
    );
  }
}