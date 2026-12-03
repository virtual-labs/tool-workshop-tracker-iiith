import type { Status } from "@/server/workshops";

export const STATUS_LABEL: Record<Status, string> = {
  scheduled: "Scheduled",
  due: "Results due",
  completed: "Completed",
};

/**
 * The theme's semantic stat-card pastels (vlabs-theme-reference.md):
 * pink = scheduled/pending, peach = in progress, mint = completed.
 */
export const STATUS_STYLE: Record<Status, string> = {
  scheduled: "bg-vl-pink",
  due: "bg-vl-peach",
  completed: "bg-vl-mint",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold text-vl-text ${STATUS_STYLE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
