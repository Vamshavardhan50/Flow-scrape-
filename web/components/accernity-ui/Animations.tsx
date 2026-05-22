"use client";

import { cn } from "@/lib/utils";
import { motion, useAnimation, useInView } from "framer-motion";
import { useEffect, useRef } from "react";

interface SparklesTextProps {
  text: string;
  className?: string;
  sparkleColor?: string;
  /** Number of sparkle particles */
  count?: number;
}

interface Sparkle {
  id: string;
  x: string;
  y: string;
  size: number;
  delay: number;
  duration: number;
}

function generateSparkles(count: number): Sparkle[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `sparkle-${i}`,
    x: `${Math.random() * 100}%`,
    y: `${Math.random() * 100}%`,
    size: Math.random() * 6 + 4,
    delay: Math.random() * 2,
    duration: Math.random() * 1.5 + 0.8,
  }));
}

export function SparklesText({
  text,
  className,
  sparkleColor = "#a855f7",
  count = 8,
}: SparklesTextProps) {
  const sparkles = generateSparkles(count);

  return (
    <div className={cn("relative inline-flex", className)}>
      {sparkles.map((s) => (
        <motion.svg
          key={s.id}
          className="absolute pointer-events-none"
          style={{ left: s.x, top: s.y, width: s.size, height: s.size }}
          viewBox="0 0 24 24"
          fill={sparkleColor}
          initial={{ scale: 0, opacity: 0 }}
          animate={{
            scale: [0, 1, 0],
            opacity: [0, 1, 0],
            rotate: [0, 90, 180],
          }}
          transition={{
            duration: s.duration,
            delay: s.delay,
            repeat: Infinity,
            repeatDelay: Math.random() * 3 + 1,
          }}
        >
          <path d="M12 0L14.09 8.26L22 6L15.45 11.82L18 20L12 15.27L6 20L8.55 11.82L2 6L9.91 8.26L12 0Z" />
        </motion.svg>
      ))}
      <span className="relative z-10">{text}</span>
    </div>
  );
}

/** Animated gradient text that shifts colors */
export function AnimatedGradientText({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.span
      className={cn("bg-clip-text text-transparent inline-block", className)}
      style={{
        backgroundImage:
          "linear-gradient(90deg, #a855f7, #6366f1, #3b82f6, #a855f7)",
        backgroundSize: "200%",
      }}
      animate={{ backgroundPosition: ["0% center", "200% center"] }}
      transition={{
        duration: 4,
        repeat: Infinity,
        ease: "linear",
      }}
    >
      {children}
    </motion.span>
  );
}

/** A single glowing beam that rotates */
export function GlowingBeam({
  className,
  color = "blue",
}: {
  className?: string;
  color?: "blue" | "violet" | "emerald" | "rose";
}) {
  const COLOR_MAP: Record<string, string> = {
    blue: "from-blue-500/0 via-blue-500/60 to-blue-500/0",
    violet: "from-violet-500/0 via-violet-500/60 to-violet-500/0",
    emerald: "from-emerald-500/0 via-emerald-500/60 to-emerald-500/0",
    rose: "from-rose-500/0 via-rose-500/60 to-rose-500/0",
  };

  return (
    <motion.div
      className={cn(
        "absolute inset-0 pointer-events-none overflow-hidden",
        className,
      )}
      aria-hidden
    >
      <motion.div
        className={cn(
          "absolute inset-auto left-1/4 top-0 h-px w-1/2 bg-gradient-to-r",
          COLOR_MAP[color] ?? COLOR_MAP.blue,
        )}
        animate={{ opacity: [0, 1, 0], x: ["-50%", "150%"] }}
        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
      />
    </motion.div>
  );
}

/** Fade-in-up container that stagger-animates children */
export function StaggeredContainer({
  children,
  className,
  staggerDelay = 0.1,
}: {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const controls = useAnimation();

  useEffect(() => {
    if (isInView) controls.start("visible");
  }, [isInView, controls]);

  return (
    <motion.div
      ref={ref}
      className={className}
      initial="hidden"
      animate={controls}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: staggerDelay } },
      }}
    >
      {children}
    </motion.div>
  );
}

/** Individual animated child for StaggeredContainer */
export function StaggeredItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
      }}
    >
      {children}
    </motion.div>
  );
}

/** Shimmer skeleton placeholder */
export function ShimmerBox({
  className,
  rounded = "rounded-md",
}: {
  className?: string;
  rounded?: string;
}) {
  return (
    <motion.div
      className={cn(
        "relative overflow-hidden bg-muted",
        rounded,
        className,
      )}
    >
      <motion.div
        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent"
        animate={{ x: ["−100%", "200%"] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
      />
    </motion.div>
  );
}

/** Pulsing status ring around an icon/avatar */
export function PulseRing({
  children,
  active = true,
  color = "blue",
  className,
}: {
  children: React.ReactNode;
  active?: boolean;
  color?: "blue" | "emerald" | "rose" | "amber";
  className?: string;
}) {
  const RING_MAP: Record<string, string> = {
    blue: "ring-blue-500/50",
    emerald: "ring-emerald-500/50",
    rose: "ring-rose-500/50",
    amber: "ring-amber-500/50",
  };

  return (
    <div className={cn("relative inline-flex", className)}>
      {active && (
        <motion.span
          className={cn(
            "absolute inset-0 rounded-full ring-2",
            RING_MAP[color] ?? RING_MAP.blue,
          )}
          animate={{ scale: [1, 1.35, 1], opacity: [0.7, 0, 0.7] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      {children}
    </div>
  );
}
