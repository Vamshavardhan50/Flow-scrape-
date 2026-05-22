"use client";

import { NetworkIcon, SparklesIcon, TimerIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type AiBuilderPhase = "thinking" | "placing";

function ElapsedTimer() {
  const [seconds, setSeconds] = useState(0);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    ref.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      if (ref.current) clearInterval(ref.current);
    };
  }, []);

  return (
    <span className="flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
      <TimerIcon className="w-3 h-3" />
      {seconds}s
    </span>
  );
}

interface AiBuilderOverlayProps {
  phase: AiBuilderPhase;
  placedCount?: number;
  totalCount?: number;
}

export function AiBuilderOverlay({
  phase,
  placedCount = 0,
  totalCount = 0,
}: AiBuilderOverlayProps) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/65 backdrop-blur-[3px]">
      {/* Gradient-border card */}
      <div
        className="rounded-2xl p-px shadow-2xl"
        style={{
          background:
            "linear-gradient(90deg,#a855f7 0%,#3b82f6 50%,#a855f7 100%)",
          backgroundSize: "200% 100%",
          animation: "shimmer 2.5s linear infinite",
          boxShadow: "0 0 40px 0 rgba(168,85,247,0.25)",
        }}
      >
        <div className="rounded-2xl bg-card px-8 py-7 w-[390px] space-y-5">
          {/* Header row */}
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center animate-pulse-ring flex-shrink-0 ${
                phase === "thinking" ? "bg-purple-500/15" : "bg-blue-500/15"
              }`}
            >
              {phase === "thinking" ? (
                <SparklesIcon className="w-6 h-6 text-purple-400" />
              ) : (
                <NetworkIcon className="w-6 h-6 text-blue-400" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm leading-tight">
                {phase === "thinking"
                  ? "AI is building your workflow..."
                  : "Placing nodes on canvas..."}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                {phase === "thinking"
                  ? "Gemini 2.5 Flash is designing your node graph"
                  : `Animating ${totalCount} node${totalCount !== 1 ? "s" : ""} into the editor`}
              </p>
            </div>
          </div>

          {/* Thinking phase — indeterminate progress + timer */}
          {phase === "thinking" && (
            <>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    background:
                      "linear-gradient(90deg,#a855f7,#3b82f6,#a855f7)",
                    backgroundSize: "200% 100%",
                    animation:
                      "progress-slide 1.6s ease-in-out infinite, shimmer 2.5s linear infinite",
                    width: "55%",
                  }}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  Powered by Gemini 2.5 Flash
                </span>
                <ElapsedTimer />
              </div>
            </>
          )}

          {/* Placing phase — node counter */}
          {phase === "placing" && (
            <div className="space-y-3">
              {/* progress bar fills as nodes are placed */}
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    background: "linear-gradient(90deg,#3b82f6,#6366f1)",
                    width:
                      totalCount > 0
                        ? `${Math.round((placedCount / totalCount) * 100)}%`
                        : "0%",
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-blue-400 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
                  Adding node {placedCount} of {totalCount}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {totalCount > 0
                    ? `${Math.round((placedCount / totalCount) * 100)}%`
                    : ""}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
