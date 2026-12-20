export type FilterOption = {
  value: string;
  label: string;
};

export const filterOptions = {
  location: [
    { value: "Hanoi", label: "Hà Nội" },
    { value: "Ho Chi Minh City", label: "TP. Hồ Chí Minh" },
    { value: "Da Nang", label: "Đà Nẵng" },
    { value: "Bac Ninh", label: "Bắc Ninh" },
    { value: "Hai Phong", label: "Hải Phòng" },
    { value: "remote", label: "Remote" },
  ],
  employment_type: [
    { value: "full_time", label: "Full-time" },
    { value: "part_time", label: "Part-time" },
    { value: "contract", label: "Contract" },
    { value: "internship", label: "Internship" },
    { value: "unknown", label: "Không rõ" },
  ],
  seniority: [
    { value: "intern", label: "Intern" },
    { value: "junior", label: "Junior" },
    { value: "mid", label: "Mid-level" },
    { value: "senior", label: "Senior" },
    { value: "lead", label: "Lead/Manager" },
    { value: "unknown", label: "Không rõ" },
  ],
  work_model: [
    { value: "remote", label: "Remote" },
    { value: "hybrid", label: "Hybrid" },
    { value: "onsite", label: "Onsite" },
    { value: "unknown", label: "Không rõ" },
  ],
};

export function withCurrentOption(
  options: FilterOption[],
  current?: string | null,
): FilterOption[] {
  if (!current || options.some((option) => option.value === current)) {
    return options;
  }
  return [{ value: current, label: current }, ...options];
}