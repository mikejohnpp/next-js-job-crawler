import { notFound } from "next/navigation";
import { getEnv } from "./jobs";

export async function isAdminEnabled(): Promise<boolean> {
  const env = (await getEnv()) as unknown as Record<string, unknown>;
  return env.ADMIN_ENABLED === "true" || process.env.ADMIN_ENABLED === "true";
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdminEnabled())) {
    notFound();
  }
}