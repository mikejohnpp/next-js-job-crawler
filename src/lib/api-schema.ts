import { z } from "zod";

export const listJobsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().trim().min(1).optional(),
  q: z.string().trim().max(200).optional(),
  skills: z.string().trim().max(500).optional(),
  location: z.string().trim().max(200).optional(),
  employment_type: z.string().trim().max(80).optional(),
  seniority: z.string().trim().max(80).optional(),
  work_model: z.string().trim().max(80).optional(),
});

export const jobSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9][a-z0-9-]*$/, "Invalid job slug");