export async function getEnv() {
  const cloudflare = await import("cloudflare:workers");
  return cloudflare.env;
}

export type JobListItem = {
  id: string;
  slug: string;
  title: string;
  company: string | null;
  location_text: string | null;
  is_remote: number | null;
  salary_text: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  salary_period: string | null;
  employment_type: string | null;
  seniority: string | null;
  role_category: string | null;
  work_model: string | null;
  skills: string[];
  apply_url: string | null;
  source_url: string | null;
  source_platform: string | null;
  source_published_at: string | null;
  published_at: string | null;
  expires_at: string | null;
  is_new: boolean;
};

export type JobDetail = JobListItem & {
  description_text: string | null;
};

type JobRow = {
  id: string;
  slug: string;
  title: string;
  company: string | null;
  location_text: string | null;
  is_remote: number | null;
  salary_text: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  salary_period: string | null;
  employment_type: string | null;
  seniority: string | null;
  role_category: string | null;
  work_model: string | null;
  skills_text: string | null;
  skills_csv: string | null;
  apply_url: string | null;
  source_url: string | null;
  source_platform: string | null;
  source_published_at: string | null;
  published_at: string | null;
  expires_at: string | null;
  description_text?: string | null;
};

export type JobListQuery = {
  limit: number;
  cursor?: string | null;
  q?: string | null;
  skills?: string | null;
  location?: string | null;
  employment_type?: string | null;
  seniority?: string | null;
  work_model?: string | null;
  date_from?: string | null;
  date_to?: string | null;
  sort?: "latest" | "oldest" | null;
};

const JOB_COLUMNS = `
  j.id,
  j.slug,
  j.title,
  j.company,
  j.location_text,
  j.is_remote,
  j.salary_text,
  j.salary_min,
  j.salary_max,
  j.salary_currency,
  j.salary_period,
  j.employment_type,
  j.seniority,
  j.role_category,
  j.work_model,
  j.skills_text,
  (SELECT GROUP_CONCAT(js.skill, ',') FROM job_skills js WHERE js.job_id = j.id) AS skills_csv,
  j.apply_url,
  j.source_url,
  j.source_platform,
  j.source_published_at,
  j.published_at,
  j.expires_at
`;

const FROM_JOBS = `FROM jobs j`;

function parseSkills(value: string | null): string[] {
  if (!value) return [];
  return Array.from(
    new Set(
      value
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean),
    ),
  );
}

function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function normalizeSkills(value: string | null | undefined): string[] | null {
  if (!value) return null;
  const skills = Array.from(
    new Set(value.split(",").map((skill) => skill.trim()).filter(Boolean)),
  );
  return skills.length > 0 ? skills.slice(0, 20) : null;
}

function buildMatchQuery(query: string): string | null {
  const terms = query
    .split(/\s+/)
    .map((term) => term.replace(/[^\p{L}\p{N}_-]/gu, "").trim())
    .filter(Boolean);

  if (terms.length === 0) return null;

  return terms
    .map((term) => `"${term.replace(/"/g, '""')}"`)
    .join(" AND ");
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

const NEW_WINDOW_MS = 24 * 60 * 60 * 1000;

type Cursor = {
  publishedAt: string;
  id: string;
  sort: "latest" | "oldest";
};

function isNew(publishedAt: string | null): boolean {
  if (!publishedAt) return false;
  const time = Date.parse(publishedAt);
  return Number.isFinite(time) && time >= Date.now() - NEW_WINDOW_MS;
}

function nextDayExclusiveUtc(date: string): string {
  const start = new Date(`${date}T00:00:00.000Z`).getTime();
  if (!Number.isFinite(start)) return date;
  return new Date(start + 86400000).toISOString();
}

function encodeCursor(
  publishedAt: string,
  id: string,
  sort: "latest" | "oldest",
): string {
  const json = JSON.stringify({ p: publishedAt, id, s: sort });
  const bytes = new TextEncoder().encode(json);
  const binary = String.fromCharCode(...bytes);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function decodeCursor(cursor: string): Cursor | null {
  try {
    const base64 = cursor.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as {
      p?: unknown;
      id?: unknown;
      s?: unknown;
    };
    if (
      typeof parsed.p !== "string" ||
      typeof parsed.id !== "string" ||
      parsed.p.length === 0 ||
      parsed.id.length === 0 ||
      (parsed.s !== undefined &&
        parsed.s !== "latest" &&
        parsed.s !== "oldest")
    ) {
      return null;
    }
    return {
      publishedAt: parsed.p,
      id: parsed.id,
      sort: parsed.s === "oldest" ? "oldest" : "latest",
    };
  } catch {
    return null;
  }
}

export async function listJobs(query: JobListQuery): Promise<{
  items: JobListItem[];
  nextCursor: string | null;
}> {
  const sort = query.sort ?? "latest";
  const conditions: string[] = [
    "j.status = 'published'",
    "j.published_at IS NOT NULL",
  ];
  const bindings: (string | number | null)[] = [];

  if (query.date_from) {
    conditions.push("j.published_at >= ?");
    bindings.push(`${query.date_from}T00:00:00.000Z`);
  }

  if (query.date_to) {
    conditions.push("j.published_at < ?");
    bindings.push(nextDayExclusiveUtc(query.date_to));
  }

  if (query.cursor) {
    const cursor = decodeCursor(query.cursor);
    if (!cursor || cursor.sort !== sort) {
      throw new Error("INVALID_CURSOR");
    }
    if (sort === "oldest") {
      conditions.push(
        "(j.published_at > ? OR (j.published_at = ? AND j.id > ?))",
      );
      bindings.push(cursor.publishedAt, cursor.publishedAt, cursor.id);
    } else {
      conditions.push(
        "(j.published_at < ? OR (j.published_at = ? AND j.id < ?))",
      );
      bindings.push(cursor.publishedAt, cursor.publishedAt, cursor.id);
    }
  }

  const match = buildMatchQuery(query.q ?? "");
  if (match) {
    conditions.push("j.rowid IN (SELECT rowid FROM jobs_fts WHERE jobs_fts MATCH ?)");
    bindings.push(match);
  }

  const skills = normalizeSkills(query.skills);
  if (skills && skills.length > 0) {
    conditions.push(
      `EXISTS (
        SELECT 1 FROM job_skills js
        WHERE js.job_id = j.id AND js.skill IN (${skills.map(() => "?").join(",")})
      )`,
    );
    bindings.push(...skills);
  }

  if (query.location) {
    conditions.push("j.location_text LIKE ? ESCAPE '\\'");
    bindings.push(`%${escapeLike(query.location)}%`);
  }

  if (query.employment_type) {
    conditions.push("j.employment_type = ?");
    bindings.push(query.employment_type);
  }

  if (query.seniority) {
    conditions.push("j.seniority = ?");
    bindings.push(query.seniority);
  }

  if (query.work_model) {
    conditions.push("j.work_model = ?");
    bindings.push(query.work_model);
  }

  const order = sort === "oldest" ? "ASC" : "DESC";
  const sql = `
    SELECT ${JOB_COLUMNS}
    ${FROM_JOBS}
    WHERE ${conditions.join(" AND ")}
    ORDER BY j.published_at ${order}, j.id ${order}
    LIMIT ?
  `;

  const result = await (await getEnv()).DB.prepare(sql)
    .bind(...bindings, query.limit + 1)
    .all<JobRow>();

  const hasMore = result.results.length > query.limit;
  const rows = hasMore ? result.results.slice(0, query.limit) : result.results;
  const last = rows[rows.length - 1];

  return {
    items: rows.map(toListItem),
    nextCursor:
      hasMore && last
        ? encodeCursor(last.published_at ?? "", last.id, sort)
        : null,
  };
}

export async function getJobBySlug(slug: string): Promise<JobDetail | null> {
  const sql = `
    SELECT ${JOB_COLUMNS},
           j.description_text
    ${FROM_JOBS}
    WHERE j.slug = ?1
    LIMIT 1
  `;

  const row = await (await getEnv()).DB.prepare(sql).bind(slug).first<JobRow>();
  return row ? toJobDetail(row) : null;
}

function toListItem(row: JobRow): JobListItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    company: row.company,
    location_text: row.location_text,
    is_remote: row.is_remote,
    salary_text: row.salary_text,
    salary_min: row.salary_min,
    salary_max: row.salary_max,
    salary_currency: row.salary_currency,
    salary_period: row.salary_period,
    employment_type: row.employment_type,
    seniority: row.seniority,
    role_category: row.role_category,
    work_model: row.work_model,
    skills: parseSkills(row.skills_csv ?? row.skills_text),
    apply_url: safeHttpUrl(row.apply_url),
    source_url: safeHttpUrl(row.source_url),
    source_platform: row.source_platform,
    source_published_at: row.source_published_at,
    published_at: row.published_at,
    expires_at: row.expires_at,
    is_new: isNew(row.published_at),
  };
}

type Statement = {
  bind(...values: unknown[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
};

type DbBinding = {
  prepare(sql: string): Statement;
  batch(statements: unknown[]): Promise<unknown>;
};

export async function getDb(): Promise<DbBinding> {
  const env = (await getEnv()) as unknown as { DB: DbBinding };
  return env.DB;
}

export type AdminJob = JobDetail & {
  status: string;
  quality_score: number | null;
  is_spam: number | null;
  created_at: string;
  updated_at: string;
};

type AdminJobRow = JobRow & {
  status: string;
  quality_score: number | null;
  is_spam: number | null;
  created_at: string;
  updated_at: string;
};

export async function listAdminJobs(): Promise<AdminJob[]> {
  const sql = `
    SELECT ${JOB_COLUMNS},
           j.status,
           j.description_text,
           j.quality_score,
           j.is_spam,
           j.created_at,
           j.updated_at
    ${FROM_JOBS}
    ORDER BY CASE j.status
      WHEN 'published' THEN 0
      WHEN 'draft' THEN 1
      ELSE 2
    END, j.published_at DESC, j.id DESC
  `;

  const result = await (await getDb()).prepare(sql).all<AdminJobRow>();
  return result.results.map(toAdminJob);
}

export async function getAdminJobBySlug(slug: string): Promise<AdminJob | null> {
  const sql = `
    SELECT ${JOB_COLUMNS},
           j.status,
           j.description_text,
           j.quality_score,
           j.is_spam,
           j.created_at,
           j.updated_at
    ${FROM_JOBS}
    WHERE j.slug = ?1
    LIMIT 1
  `;

  const row = await (await getDb()).prepare(sql).bind(slug).first<AdminJobRow>();
  return row ? toAdminJob(row) : null;
}

export async function replaceJobSkills(
  jobId: string,
  skills: string[],
): Promise<void> {
  const db = await getDb();
  const statements = [db.prepare("DELETE FROM job_skills WHERE job_id = ?1").bind(jobId)];
  for (const skill of skills) {
    statements.push(
      db.prepare("INSERT INTO job_skills (job_id, skill) VALUES (?1, ?2)").bind(jobId, skill),
    );
  }
  if (statements.length > 0) {
    await db.batch(statements);
  }
}

export async function listAdminAudit(limit = 50): Promise<Array<{
  id: number;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
}>> {
  const result = await (await getDb()).prepare(
    "SELECT id, actor, action, entity_type, entity_id, created_at FROM admin_audit ORDER BY id DESC LIMIT ?1",
  )
    .bind(limit)
    .all<{
      id: number;
      actor: string;
      action: string;
      entity_type: string;
      entity_id: string;
      created_at: string;
    }>();
  return result.results;
}

function toJobDetail(row: JobRow): JobDetail {
  return {
    ...toListItem(row),
    description_text: row.description_text ?? null,
  };
}

function toAdminJob(row: AdminJobRow): AdminJob {
  return {
    ...toJobDetail(row),
    status: row.status,
    quality_score: row.quality_score,
    is_spam: row.is_spam,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}