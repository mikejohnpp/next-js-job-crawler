import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).nullable();

export const updateJobSchema = z.object({
  slug: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1).max(300),
  company: optionalText(200),
  location_text: optionalText(200),
  is_remote: z.boolean(),
  salary_text: optionalText(200),
  salary_min: z.number().int().min(0).max(1_000_000_000).nullable(),
  salary_max: z.number().int().min(0).max(1_000_000_000).nullable(),
  salary_currency: optionalText(20),
  salary_period: optionalText(30),
  employment_type: optionalText(80),
  seniority: optionalText(80),
  role_category: optionalText(80),
  work_model: optionalText(80),
  description_text: z.string().max(20_000).nullable(),
  status: z.enum(["draft", "published", "archived", "expired"]),
  expires_at: optionalText(40),
  skills: z.string().trim().max(2_000),
});