"use server";

import { revalidatePath } from "next/cache";
import { isAdminEnabled } from "@/lib/admin";
import { updateJobSchema } from "@/lib/admin-schema";
import type { UpdateJobState } from "@/lib/admin-state";
import { getAdminJobBySlug, getDb, getEnv } from "@/lib/jobs";

function optionalText(formData: FormData, key: string): string | null {
  const value = formData.get(key);
  if (value === null || value === "") return null;
  return String(value);
}

function optionalNumber(formData: FormData, key: string): number | null {
  const value = formData.get(key);
  if (value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
}

export async function updateJobAction(
  _previous: UpdateJobState,
  formData: FormData,
): Promise<UpdateJobState> {
  if (!(await isAdminEnabled())) {
    return { ok: false, message: "Admin is disabled." };
  }

  const raw = {
    slug: String(formData.get("slug") ?? ""),
    title: String(formData.get("title") ?? ""),
    company: optionalText(formData, "company"),
    location_text: optionalText(formData, "location_text"),
    is_remote: formData.get("is_remote") === "on",
    salary_text: optionalText(formData, "salary_text"),
    salary_min: optionalNumber(formData, "salary_min"),
    salary_max: optionalNumber(formData, "salary_max"),
    salary_currency: optionalText(formData, "salary_currency"),
    salary_period: optionalText(formData, "salary_period"),
    employment_type: optionalText(formData, "employment_type"),
    seniority: optionalText(formData, "seniority"),
    role_category: optionalText(formData, "role_category"),
    work_model: optionalText(formData, "work_model"),
    description_text: (() => {
      const value = formData.get("description_text");
      if (value === null || String(value).trim() === "") return null;
      return String(value);
    })(),
    status: String(formData.get("status") ?? "draft"),
    expires_at: optionalText(formData, "expires_at"),
    skills: String(formData.get("skills") ?? ""),
  };

  const parsed = updateJobSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Validation failed.",
      details: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    };
  }

  const { slug, skills, ...job } = parsed.data;
  const current = await getAdminJobBySlug(slug);
  if (!current) {
    return { ok: false, message: "Job not found." };
  }

  const skillList = Array.from(
    new Set(skills.split(",").map((skill) => skill.trim()).filter(Boolean)),
  ).slice(0, 100);

  const salaryUnknown =
    job.salary_text === null ||
    job.salary_text.trim() === "" ||
    ["unknown", "unspecified"].includes(job.salary_text.trim().toLowerCase())
      ? 1
      : 0;

  const publishedAt =
    job.status === "published"
      ? current.published_at ?? new Date().toISOString()
      : current.published_at;

  const description = job.description_text?.trim() ? job.description_text : null;
  const after = JSON.stringify({
    ...current,
    ...job,
    description_text: description,
    salary_unknown: salaryUnknown,
    skills_text: skillList.join(", "),
    published_at: publishedAt,
  });

  const env = (await getEnv()) as unknown as Record<string, unknown>;
  const actor = String(env.ADMIN_ACTOR ?? process.env.ADMIN_ACTOR ?? "cloudflare-access");

  const db = await getDb();
  const statements = [
    db.prepare(
      `UPDATE jobs
       SET title = ?1,
           company = ?2,
           location_text = ?3,
           is_remote = ?4,
           salary_text = ?5,
           salary_min = ?6,
           salary_max = ?7,
           salary_currency = ?8,
           salary_period = ?9,
           salary_unknown = ?10,
           employment_type = ?11,
           seniority = ?12,
           role_category = ?13,
           work_model = ?14,
           description_text = ?15,
           skills_text = ?16,
           status = ?17,
           published_at = ?18,
           expires_at = ?19,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?20`,
    ).bind(
      job.title,
      job.company,
      job.location_text,
      job.is_remote ? 1 : 0,
      job.salary_text,
      job.salary_min,
      job.salary_max,
      job.salary_currency,
      job.salary_period,
      salaryUnknown,
      job.employment_type,
      job.seniority,
      job.role_category,
      job.work_model,
      description,
      skillList.join(", "),
      job.status,
      publishedAt,
      job.expires_at,
      current.id,
    ),
    db.prepare("DELETE FROM job_skills WHERE job_id = ?1").bind(current.id),
    ...skillList.map((skill) =>
      db.prepare("INSERT INTO job_skills (job_id, skill) VALUES (?1, ?2)").bind(current.id, skill),
    ),
    db.prepare(
      `INSERT INTO admin_audit (actor, action, entity_type, entity_id, before_json, after_json)
       VALUES (?1, 'update_job', 'job', ?2, ?3, ?4)`,
    ).bind(actor, current.id, JSON.stringify(current), after),
  ];

  try {
    await db.batch(statements);
  } catch (error) {
    console.error("Admin update job failed", error);
    return { ok: false, message: "Could not update job." };
  }

  revalidatePath("/jobs");
  revalidatePath(`/jobs/${slug}`);
  revalidatePath("/admin");
  revalidatePath(`/admin/jobs/${slug}`);

  return { ok: true, message: "Đã cập nhật job." };
}