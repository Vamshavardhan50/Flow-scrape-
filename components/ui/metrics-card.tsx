"use client";

import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { motion, useInView, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";

interface MetricsCardProps {
  title: string;
  value: number | string;
  icon?: LucideIcon;
  /** Optional sub-text shown below the value */
  description?: string;
  /** Optional trend indicator */
  trend?: {
    value: number;
    label?: string;
    direction: "up" | "down" | "neutral";
  };
  /** Animate numeric values counting up. Only works when `value` is a number. */
  animateCount?: boolean;
  className?: string;
  iconClassName?: string;
  /** Gradient preset for the icon background */
  accent?: "blue" | "emerald" | "violet" | "amber" | "rose" | "slate";
}

const ACCENT_CLASSES: Record<string, string> = {
  blue: "bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400",
  emerald:
    "bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400",
  violet:
    "bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400",
  amber: "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400",
  rose: "bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400",
  slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};

function AnimatedNumber({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, { stiffness: 100, damping: 22 });
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (isInView) motionValue.set(value);
  }, [isInView, value, motionValue]);

  useEffect(() => {
    return springValue.on("change", (latest) => {
      if (ref.current) {
        ref.current.textContent = Intl.NumberFormat("en-US").format(
          Math.round(latest),
        );
      }
    });
  }, [springValue]);

  return (
    <span ref={ref} className={className}>
      0
    </span>
  );
}

export function MetricsCard({
  title,
  value,
  icon: Icon,
  description,
  trend,
  animateCount = true,
  className,
  iconClassName,
  accent = "blue",
}: MetricsCardProps) {
  const isNumeric = typeof value === "number";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <Card
        className={cn(
          "overflow-hidden border hover:shadow-md transition-shadow duration-200",
          className,
        )}
      >
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-muted-foreground truncate">
                {title}
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                {isNumeric && animateCount ? (
                  <AnimatedNumber
                    value={value as number}
                    className="text-2xl font-bold tracking-tight"
                  />
                ) : (
                  <span className="text-2xl font-bold tracking-tight">
                    {isNumeric
                      ? Intl.NumberFormat("en-US").format(value as number)
                      : value}
                  </span>
                )}
                {trend && (
                  <span
                    className={cn(
                      "text-xs font-medium",
                      trend.direction === "up" && "text-emerald-500",
                      trend.direction === "down" && "text-red-500",
                      trend.direction === "neutral" &&
                        "text-muted-foreground",
                    )}
                  >
                    {trend.direction === "up" && "↑"}
                    {trend.direction === "down" && "↓"}
                    {Math.abs(trend.value)}%{" "}
                    {trend.label ?? "vs last period"}
                  </span>
                )}
              </div>
              {description && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {description}
                </p>
              )}
            </div>

            {Icon && (
              <div
                className={cn(
                  "flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center",
                  ACCENT_CLASSES[accent] ?? ACCENT_CLASSES.blue,
                  iconClassName,
                )}
              >
                <Icon className="w-5 h-5" />
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

/** Grid wrapper that staggers child metric card animations */
export function MetricsGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={cn(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
        className,
      )}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.08 } },
      }}
      initial="hidden"
      animate="show"
    >
      {children}
    </motion.div>
  );
}
