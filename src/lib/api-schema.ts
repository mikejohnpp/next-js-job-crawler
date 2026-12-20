import { z } from "zod";

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD")
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }, "Invalid date");

export const listJobsQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
    cursor: z.string().trim().min(1).optional(),
    q: z.string().trim().max(200).optional(),
    skills: z.string().trim().max(500).optional(),
    location: z.string().trim().max(200).optional(),
    employment_type: z.string().trim().max(80).optional(),
    seniority: z.string().trim().max(80).optional(),
    work_model: z.string().trim().max(80).optional(),
    date_from: isoDate.optional(),
    date_to: isoDate.optional(),
    sort: z.enum(["latest", "oldest"]).default("latest"),
  })
  .superRefine((value, context) => {
    if (value.date_from && value.date_to && value.date_from > value.date_to) {
      context.addIssue({
        code: "custom",
        path: ["date_to"],
        message: "date_to must be greater than or equal to date_from",
      });
    }
  });

export const jobSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9][a-z0-9-]*$/, "Invalid job slug");