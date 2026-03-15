"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { TaskRegistry } from "@/lib/workflow/task/Registry";
import { TaskType } from "@/lib/types";
import { ExecutionStatusDot } from "./execution-status-badge";
import { motion } from "framer-motion";

interface WorkflowNodeComponentProps {
  taskType: TaskType;
  label?: string;
  status?: string;
  /** Optional phase number for ordering display */
  phaseNumber?: number;
  /** Credits consumed by this node */
  creditsConsumed?: number;
  /** Whether this node is currently active */
  isActive?: boolean;
  className?: string;
  onClick?: () => void;
}

export function WorkflowNodeComponent({
  taskType,
  label,
  status,
  phaseNumber,
  creditsConsumed,
  isActive = false,
  className,
  onClick,
}: WorkflowNodeComponentProps) {
  const task = TaskRegistry[taskType];
  if (!task) return null;

  const Icon = task.icon;
  const displayLabel = label ?? task.label;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      className={cn(
        "group flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5 shadow-sm transition-all duration-150",
        isActive &&
          "ring-2 ring-blue-500/60 border-blue-300 dark:border-blue-700",
        onClick && "cursor-pointer hover:shadow-md hover:border-primary/40",
        className,
      )}
    >
      {/* Phase number bubble */}
      {phaseNumber !== undefined && (
        <span className="flex-shrink-0 w-5 h-5 rounded-full bg-muted text-muted-foreground text-[10px] font-bold flex items-center justify-center">
          {phaseNumber}
        </span>
      )}

      {/* Icon */}
      <div
        className={cn(
          "flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center",
          "bg-primary/10 text-primary",
        )}
      >
        <Icon className="w-4 h-4" />
      </div>

      {/* Label & type */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium leading-tight truncate">
          {displayLabel}
        </p>
        <p className="text-[10px] text-muted-foreground font-mono truncate">
          {taskType}
        </p>
      </div>

      {/* Right side: status + credits */}
      <div className="flex-shrink-0 flex flex-col items-end gap-1">
        {status && <ExecutionStatusDot status={status} />}
        {creditsConsumed !== undefined && creditsConsumed > 0 && (
          <Badge
            variant="outline"
            className="text-[10px] px-1.5 py-0 font-mono text-amber-600 border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800"
          >
            ⚡{creditsConsumed}
          </Badge>
        )}
      </div>
    </motion.div>
  );
}
