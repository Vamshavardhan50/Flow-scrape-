import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2Icon,
  XCircleIcon,
  ClockIcon,
  LoaderIcon,
  PauseCircleIcon,
  CircleDotIcon,
} from "lucide-react";

type Status =
  | "PENDING"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "PAUSED"
  | "SCHEDULED"
  | string;

const STATUS_CONFIG: Record<
  string,
  {
    label: string;
    icon: React.ElementType;
    variant: "default" | "secondary" | "destructive" | "outline";
    className: string;
  }
> = {
  COMPLETED: {
    label: "Completed",
    icon: CheckCircle2Icon,
    variant: "default",
    className:
      "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800",
  },
  FAILED: {
    label: "Failed",
    icon: XCircleIcon,
    variant: "destructive",
    className:
      "bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-400 dark:border-red-800",
  },
  RUNNING: {
    label: "Running",
    icon: LoaderIcon,
    variant: "default",
    className:
      "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-400 dark:border-blue-800",
  },
  PENDING: {
    label: "Pending",
    icon: ClockIcon,
    variant: "outline",
    className:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800",
  },
  PAUSED: {
    label: "Paused",
    icon: PauseCircleIcon,
    variant: "outline",
    className:
      "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
  },
  SCHEDULED: {
    label: "Scheduled",
    icon: ClockIcon,
    variant: "outline",
    className:
      "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-950/30 dark:text-violet-400 dark:border-violet-800",
  },
};

const FALLBACK_CONFIG = {
  label: "Unknown",
  icon: CircleDotIcon,
  variant: "outline" as const,
  className: "bg-muted text-muted-foreground border-muted",
};

interface ExecutionStatusBadgeProps {
  status: Status;
  /** Show the icon. Defaults to true. */
  showIcon?: boolean;
  /** Animate the icon when status is RUNNING. Defaults to true. */
  animated?: boolean;
  className?: string;
  size?: "sm" | "md";
}

export function ExecutionStatusBadge({
  status,
  showIcon = true,
  animated = true,
  className,
  size = "md",
}: ExecutionStatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? FALLBACK_CONFIG;
  const Icon = config.icon;
  const isRunning = status === "RUNNING" && animated;

  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex items-center gap-1.5 font-medium border",
        size === "sm" ? "text-xs px-2 py-0.5" : "text-xs px-2.5 py-1",
        config.className,
        className,
      )}
    >
      {showIcon && (
        <Icon
          className={cn(
            size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5",
            isRunning && "animate-spin",
          )}
        />
      )}
      {config.label}
    </Badge>
  );
}

/** Dot-only status indicator (no text) */
export function ExecutionStatusDot({
  status,
  className,
}: {
  status: Status;
  className?: string;
}) {
  const config = STATUS_CONFIG[status] ?? FALLBACK_CONFIG;
  const isRunning = status === "RUNNING";

  return (
    <span
      className={cn(
        "inline-block w-2.5 h-2.5 rounded-full border",
        config.className,
        isRunning && "animate-pulse",
        className,
      )}
    />
  );
}
