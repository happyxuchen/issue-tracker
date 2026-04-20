/** Mirrors backend STATUS_TRANSITIONS */
export const ISSUE_STATUSES = [
  "todo",
  "in_progress",
  "review",
  "done",
] as const;

export type IssueStatus = (typeof ISSUE_STATUSES)[number];

export const STATUS_LABELS: Record<string, string> = {
  todo: "Todo",
  in_progress: "In progress",
  review: "Review",
  done: "Done",
  open: "Todo", // legacy rows
};

/** Next statuses allowed from current (for UI buttons) */
export const NEXT_STATUSES: Record<string, string[]> = {
  todo: ["in_progress"],
  in_progress: ["review", "todo"],
  review: ["done", "in_progress"],
  done: ["todo"],
  open: ["in_progress"], // legacy
};

export function labelForStatus(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
