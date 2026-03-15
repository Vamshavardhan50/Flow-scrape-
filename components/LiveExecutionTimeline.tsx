"use client";

import { cn } from "@/lib/utils";
import { ExecutionPhaseStatus, WorkflowExecutionStatus } from "@/lib/types";
import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2Icon,
  CircleDashedIcon,
  Loader2Icon,
  XCircleIcon,
  ZapIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

type PhaseSnapshot = {
  id: string;
  number: number;
  name: string;
  status: string;
  startedAt: string | null;
  completedAt: string | null;
  creditsConsumed: number | null;
};

type ExecutionSnapshot = {
  id: string;
  status: string;
  creditsConsumed: number;
  startedAt: string | null;
  completedAt: string | null;
  phases: PhaseSnapshot[];
};

function phaseIcon(status: string) {
  if (status === ExecutionPhaseStatus.RUNNING)
    return <Loader2Icon className="w-4 h-4 text-blue-400 animate-spin" />;
  if (status === ExecutionPhaseStatus.COMPLETED)
    return <CheckCircle2Icon className="w-4 h-4 text-emerald-400" />;
  if (status === ExecutionPhaseStatus.FAILED)
    return <XCircleIcon className="w-4 h-4 text-destructive" />;
  return <CircleDashedIcon className="w-4 h-4 text-muted-foreground" />;
}

function phaseBarColor(status: string) {
  if (status === ExecutionPhaseStatus.RUNNING)
    return "bg-blue-500 animate-pulse";
  if (status === ExecutionPhaseStatus.COMPLETED) return "bg-emerald-500";
  if (status === ExecutionPhaseStatus.FAILED) return "bg-destructive";
  return "bg-muted";
}

function ElapsedTimer({ startedAt }: { startedAt: string | null }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!startedAt) return;
    const start = new Date(startedAt).getTime();
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  if (!startedAt) return null;
  const m = Math.floor(elapsed / 60);
  const s = elapsed % 60;
  return (
    <span className="font-mono text-xs text-muted-foreground">
      {m > 0 ? `${m}m ` : ""}
      {s}s
    </span>
  );
}

export default function LiveExecutionTimeline({
  executionId,
}: {
  executionId: string;
}) {
  const [data, setData] = useState<ExecutionSnapshot | null>(null);
  const [connected, setConnected] = useState(false);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource(`/api/execution-stream/${executionId}`);
    esRef.current = es;

    es.onopen = () => setConnected(true);
    es.onmessage = (e) => {
      const parsed = JSON.parse(e.data) as ExecutionSnapshot;
      setData(parsed);
    };
    es.onerror = () => {
      setConnected(false);
    };

    return () => {
      es.close();
    };
  }, [executionId]);

  if (!data) {
    return (
      <div className="flex items-center justify-center h-24 gap-2 text-muted-foreground">
        <Loader2Icon className="animate-spin w-4 h-4" />
        <span className="text-sm">Connecting to live stream...</span>
      </div>
    );
  }

  const isRunning = data.status === WorkflowExecutionStatus.RUNNING;
  const totalPhases = data.phases.length;
  const completedPhases = data.phases.filter(
    (p) => p.status === ExecutionPhaseStatus.COMPLETED,
  ).length;
  const progress =
    totalPhases > 0 ? Math.round((completedPhases / totalPhases) * 100) : 0;

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ZapIcon className="w-4 h-4 text-purple-400" />
          <span className="font-semibold text-sm">Live Execution</span>
          {connected && (
            <span className="flex items-center gap-1 text-xs text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isRunning && <ElapsedTimer startedAt={data.startedAt} />}
          <Badge
            variant="outline"
            className={cn(
              "capitalize text-xs",
              data.status === WorkflowExecutionStatus.COMPLETED &&
                "border-emerald-500 text-emerald-500",
              data.status === WorkflowExecutionStatus.FAILED &&
                "border-destructive text-destructive",
              isRunning && "border-blue-500 text-blue-400",
            )}
          >
            {data.status.toLowerCase()}
          </Badge>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>
            {completedPhases}/{totalPhases} phases
          </span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-700",
              isRunning
                ? "bg-blue-500"
                : data.status === WorkflowExecutionStatus.COMPLETED
                  ? "bg-emerald-500"
                  : "bg-destructive",
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="space-y-2">
        {data.phases.map((phase) => (
          <div key={phase.id} className="flex items-center gap-3">
            <div className="flex-shrink-0">{phaseIcon(phase.status)}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-xs font-medium truncate",
                    phase.status === ExecutionPhaseStatus.RUNNING &&
                      "text-blue-400",
                    phase.status === ExecutionPhaseStatus.COMPLETED &&
                      "text-foreground",
                    phase.status === ExecutionPhaseStatus.PENDING &&
                      "text-muted-foreground",
                  )}
                >
                  {phase.number}. {phase.name}
                </span>
                {phase.creditsConsumed != null && phase.creditsConsumed > 0 && (
                  <span className="text-[10px] text-muted-foreground flex-shrink-0">
                    {phase.creditsConsumed} cr
                  </span>
                )}
              </div>
              <div className="mt-1 h-1 rounded-full bg-muted overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    phaseBarColor(phase.status),
                    phase.status !== ExecutionPhaseStatus.COMPLETED && "w-full",
                    phase.status === ExecutionPhaseStatus.COMPLETED && "w-full",
                  )}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
