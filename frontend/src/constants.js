export const JOB_STATUS = [
  ["open", "Open"],
  ["draft", "Draft"],
  ["closed", "Closed"],
];

export const EMPLOYMENT_TYPES = [
  ["full_time", "Full-time"],
  ["part_time", "Part-time"],
  ["contract", "Contract"],
  ["intern", "Intern"],
];

export const SOURCES = [
  ["linkedin", "LinkedIn"],
  ["referral", "Referral"],
  ["career_site", "Career site"],
  ["agency", "Agency"],
  ["other", "Other"],
];

export const STAGES = [
  ["applied", "Applied"],
  ["screening", "Screening"],
  ["interview", "Interview"],
  ["offer", "Offer"],
  ["hired", "Hired"],
  ["rejected", "Rejected"],
];

export const PROJECT_STATUS = [
  ["planning", "Planning"],
  ["active", "Active"],
  ["on_hold", "On hold"],
  ["completed", "Completed"],
];

export const TASK_STATUS = [
  ["todo", "To do"],
  ["in_progress", "In progress"],
  ["done", "Done"],
];

export const PRIORITIES = [
  ["low", "Low"],
  ["medium", "Medium"],
  ["high", "High"],
  ["urgent", "Urgent"],
];

export const ROLES = [
  ["admin", "Admin"],
  ["recruiter", "Recruiter"],
  ["manager", "Manager"],
  ["member", "Member"],
];

export function labelOf(options, value) {
  const found = options.find(([key]) => key === value);
  return found ? found[1] : value || "—";
}
