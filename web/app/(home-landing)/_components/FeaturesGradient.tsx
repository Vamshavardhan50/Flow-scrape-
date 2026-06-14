import { howItWorks } from "@/lib/data";
import React from "react";
import { useId } from "react";

const GRID_PATTERNS: number[][][] = [
  [
    [7, 1],
    [8, 2],
    [9, 3],
    [10, 1],
    [11, 2],
  ],
  [
    [7, 2],
    [8, 4],
    [9, 1],
    [10, 3],
    [11, 5],
  ],
  [
    [7, 3],
    [8, 1],
    [9, 4],
    [10, 2],
    [11, 4],
  ],
  [
    [7, 4],
    [8, 2],
    [9, 5],
    [10, 3],
    [11, 1],
  ],
];

export function FeaturesGradient() {
  return (
    <div className="py-6 lg:py-8">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 max-w-7xl mx-auto">
        {howItWorks.map((feature, index) => (
          <div
            key={feature.title}
            className="animate-fade-up relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-background via-muted/30 to-muted/10 p-6 shadow-[0_12px_28px_rgba(120,94,70,0.1)]"
          >
            <Grid
              pattern={GRID_PATTERNS[index % GRID_PATTERNS.length]}
              size={18}
            />
            <p className="text-base font-semibold text-foreground relative z-20">
              {feature.title}
            </p>
            <p className="text-foreground mt-4 text-sm font-normal relative z-20">
              {feature.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export const Grid = ({
  pattern,
  size,
}: {
  pattern?: number[][];
  size?: number;
}) => {
  const p = pattern ?? GRID_PATTERNS[0];
  return (
    <div className="pointer-events-none absolute left-1/2 top-0 -ml-20 -mt-2 h-full w-full [mask-image:linear-gradient(white,transparent)]">
      <div className="absolute inset-0 bg-gradient-to-r from-background/70 via-muted/30/50 to-transparent [mask-image:radial-gradient(farthest-side_at_top,white,transparent)] opacity-100">
        <GridPattern
          width={size ?? 20}
          height={size ?? 20}
          x="-12"
          y="4"
          squares={p}
          className="absolute inset-0 h-full w-full mix-blend-overlay fill-primary/20 stroke-primary/45"
        />
      </div>
    </div>
  );
};

export function GridPattern({ width, height, x, y, squares, ...props }: any) {
  const patternId = useId();

  return (
    <svg aria-hidden="true" {...props}>
      <defs>
        <pattern
          id={patternId}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
          x={x}
          y={y}
        >
          <path d={`M.5 ${height}V.5H${width}`} fill="none" />
        </pattern>
      </defs>
      <rect
        width="100%"
        height="100%"
        strokeWidth={0}
        fill={`url(#${patternId})`}
      />
      {squares && (
        <svg x={x} y={y} className="overflow-visible">
          {squares.map(([x, y]: any, index: number) => (
            <rect
              strokeWidth="0"
              key={`${x}-${y}-${index}`}
              width={width + 1}
              height={height + 1}
              x={x * width}
              y={y * height}
            />
          ))}
        </svg>
      )}
    </svg>
  );
}
