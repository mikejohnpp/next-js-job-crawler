"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updateJobAction } from "../../actions";
import type { AdminJob } from "@/lib/jobs";
import type { UpdateJobState } from "@/lib/admin-state";

const initialState: UpdateJobState = {
  ok: false,
  message: "",
};

export function JobForm({ job }: { job: AdminJob }) {
  const [state, formAction, pending] = useActionState(
    updateJobAction,
    initialState,
  );

  return (
    <form
      action={formAction}
      className="mt-6 rounded-xl border border-border bg-surface p-5 sm:p-6"
    >
      <input type="hidden" name="slug" defaultValue={job.slug} />

      {state.message && (
        <p
          role="status"
          className={`mb-4 rounded-lg border px-3 py-2 text-sm ${
            state.ok
              ? "border-[#bce4ff] bg-[#ebf5ff] text-[#0068d6]"
              : "border-[#ffd7d7] bg-[#fff1f1] text-[#b42318]"
          }`}
        >
          {state.message}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Title
          </span>
          <input
            name="title"
            required
            defaultValue={job.title}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Company
          </span>
          <input
            name="company"
            defaultValue={job.company ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Location
          </span>
          <input
            name="location_text"
            defaultValue={job.location_text ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Salary text
          </span>
          <input
            name="salary_text"
            defaultValue={job.salary_text ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Salary min
          </span>
          <input
            name="salary_min"
            type="number"
            min={0}
            defaultValue={job.salary_min ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Salary max
          </span>
          <input
            name="salary_max"
            type="number"
            min={0}
            defaultValue={job.salary_max ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Currency
          </span>
          <input
            name="salary_currency"
            defaultValue={job.salary_currency ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Period
          </span>
          <input
            name="salary_period"
            defaultValue={job.salary_period ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Employment type
          </span>
          <input
            name="employment_type"
            defaultValue={job.employment_type ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Seniority
          </span>
          <input
            name="seniority"
            defaultValue={job.seniority ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Role category
          </span>
          <input
            name="role_category"
            defaultValue={job.role_category ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Work model
          </span>
          <input
            name="work_model"
            defaultValue={job.work_model ?? ""}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label className="flex items-center gap-2 sm:col-span-1">
          <input
            name="is_remote"
            type="checkbox"
            defaultChecked={job.is_remote === 1}
            className="h-4 w-4"
          />
          <span className="text-sm">Remote</span>
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Status
          </span>
          <select
            name="status"
            defaultValue={job.status}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          >
            <option value="draft">draft</option>
            <option value="published">published</option>
            <option value="archived">archived</option>
            <option value="expired">expired</option>
          </select>
        </label>

        <label>
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Expires at (ISO)
          </span>
          <input
            name="expires_at"
            defaultValue={job.expires_at ?? ""}
            placeholder="2027-01-18T00:00:00Z"
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label className="sm:col-span-2">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Skills (comma-separated)
          </span>
          <input
            name="skills"
            defaultValue={job.skills.join(", ")}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          />
        </label>

        <label className="sm:col-span-2">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">
            Description
          </span>
          <textarea
            name="description_text"
            rows={12}
            defaultValue={job.description_text ?? ""}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm leading-6"
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-10 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background disabled:opacity-60"
        >
          {pending ? "Đang lưu..." : "Lưu thay đổi"}
        </button>
        <Link
          href="/admin"
          className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium"
        >
          Hủy
        </Link>
      </div>
    </form>
  );
}