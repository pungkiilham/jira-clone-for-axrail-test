import type { Priority } from "@/lib/types";
import { PRIORITY_LABELS } from "@/lib/types";

const styles: Record<Priority, string> = {
  high: "bg-red-50 text-red-700 border-red-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  low: "bg-slate-50 text-slate-600 border-slate-200",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${styles[priority]}`}
    >
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
