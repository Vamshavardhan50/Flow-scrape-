import type { ExecutionStatus, PhaseStatus, WorkflowStatus } from "@/types";
import { Colors } from "@/constants/theme";

/** Map a status string to a theme color */
export function statusColor(
  status: ExecutionStatus | PhaseStatus | WorkflowStatus | string,
): string {
  switch (status) {
    case "RUNNING":
      return Colors.running;
    case "COMPLETED":
      return Colors.completed;
    case "FAILED":
      return Colors.failed;
    case "PENDING":
      return Colors.pending;
    case "CREATED":
      return Colors.created;
    case "PUBLISHED":
      return Colors.primary;
    case "DRAFT":
      return Colors.textMuted;
    default:
      return Colors.textMuted;
  }
}

/** Format a duration in ms to "1m 23s" */
export function formatDuration(
  start?: string | null,
  end?: string | null,
): string {
  if (!start) return "—";
  const ms = end
    ? new Date(end).getTime() - new Date(start).getTime()
    : Date.now() - new Date(start).getTime();
  if (ms < 0) return "—";
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${s % 60}s`;
}

/** Relative time string: "2 minutes ago" */
export function timeAgo(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffS = Math.floor(diffMs / 1000);
  if (diffS < 60) return "just now";
  const diffM = Math.floor(diffS / 60);
  if (diffM < 60) return `${diffM}m ago`;
  const diffH = Math.floor(diffM / 60);
  if (diffH < 24) return `${diffH}h ago`;
  const diffD = Math.floor(diffH / 24);
  return `${diffD}d ago`;
}

/** Abbreviate large numbers: 1500 → "1.5k" */
export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

/** Uppercase the first letter */
export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}
