import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { Button } from "../ui/button";

export const HoverEffect = ({
  items,
  className,
}: {
  items: {
    title: string;
    description: string;
    credits: number;
    price: number;
    highlighted?: boolean;
    link: string;
  }[];
  className?: string;
}) => {
  let [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <div
      className={cn(
        "grid grid-cols-1 md:grid-cols-2  lg:grid-cols-3  py-10 w-full",
        className,
      )}
    >
      {items.map((item, idx) => (
        <Link
          href={item?.link}
          key={item?.link}
          className="group relative block h-full w-full p-2"
          onMouseEnter={() => setHoveredIndex(idx)}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <AnimatePresence>
            {hoveredIndex === idx && (
              <motion.span
                className="absolute inset-0 block h-full w-full rounded-3xl bg-[linear-gradient(140deg,rgba(255,255,255,0.95),rgba(249,238,225,0.95))]"
                layoutId="hoverBackground"
                initial={{ opacity: 0 }}
                animate={{
                  opacity: 1,
                  transition: { duration: 0.15 },
                }}
                exit={{
                  opacity: 0,
                  transition: { duration: 0.15, delay: 0.2 },
                }}
              />
            )}
          </AnimatePresence>
          <Card className="group">
            <CardTitle className="flex flex-col gap-2">
              <span className="text-xl text-foreground group-hover:text-foreground">
                {item.title}
              </span>
              <span className="font-thin text-foreground">
                {item.credits} credits
              </span>
            </CardTitle>
            <CardDescription className="flex flex-col gap-2">
              <span className="text-3xl font-semibold text-foreground group-hover:text-foreground">
                ₹{item.price}
              </span>
              <span className="text-foreground">{item.description}</span>
              <div className="rounded-md border border-border bg-muted/30 px-10 py-2 text-center text-foreground">
                Buy Now
              </div>
            </CardDescription>
          </Card>
        </Link>
      ))}
    </div>
  );
};

export const Card = ({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) => {
  return (
    <div
      className={cn(
        "relative z-20 h-full w-full overflow-hidden rounded-2xl border border-border bg-[linear-gradient(145deg,#ffffff,#fbf3e9)] p-4 shadow-[0_12px_28px_rgba(120,94,70,0.1)] transition group-hover:border-border group-hover:shadow-[0_16px_36px_rgba(120,94,70,0.13)]",
        className,
      )}
    >
      <div className="relative z-50">
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
};
export const CardTitle = ({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) => {
  return (
    <h4
      className={cn("mt-4 font-bold tracking-wide text-foreground", className)}
    >
      {children}
    </h4>
  );
};
export const CardDescription = ({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) => {
  return (
    <div
      className={cn(
        "mt-8 text-sm leading-relaxed tracking-wide text-foreground",
        className,
      )}
    >
      {children}
    </div>
  );
};
