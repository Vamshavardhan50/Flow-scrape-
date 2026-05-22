"use client";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { headerRoutes, routes } from "@/lib/data";
import { MenuIcon, XIcon, ZapIcon } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useState } from "react";

function Navbar() {
  const scrollIntoView = (ele: string) => {
    let element = document.getElementById(ele.substring(1));

    if (!element) return;
    element!.scrollIntoView({
      behavior: "smooth",
    });
  };

  const isMobile = useIsMobile();
  useEffect(() => {
    setIsMobileOpen(false);
  }, [isMobile]);

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  if (isMobile) {
    return (
      <div className="sticky top-0 left-0 z-50 bg-[#0b0f14]/70 backdrop-blur-lg">
        {!isMobileOpen ? (
          <div className="flex items-center justify-between px-5 py-4">
            <Link
              className="flex items-center gap-2 text-white"
              href="/"
              aria-label="FlowScrape home"
            >
              <ZapIcon className="h-6 w-6 text-emerald-300" />
              <span className="text-sm font-semibold">FlowScrape</span>
            </Link>
            <button
              aria-label="Open navigation menu"
              onClick={() => setIsMobileOpen(true)}
              className="rounded-full border border-white/10 bg-white/5 p-2 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
          </div>
        ) : (
          <aside
            className="h-screen w-full box-border p-6 backdrop-blur-md bg-[#0b0f14]/95 absolute top-0 left-0 z-50"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <div className="flex items-center justify-between">
              <Link
                className="flex items-center gap-2 text-white"
                href="/"
                aria-label="FlowScrape home"
              >
                <ZapIcon className="h-6 w-6 text-emerald-300" />
                <span className="text-sm font-semibold">FlowScrape</span>
              </Link>
              <button
                aria-label="Close navigation menu"
                onClick={() => setIsMobileOpen(false)}
                className="rounded-full border border-white/10 bg-white/5 p-2 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-10 flex flex-col gap-6 h-full text-center items-center pt-20">
              {headerRoutes.map((route) =>
                route?.button ? (
                  <Button
                    key={route.href}
                    className="hover:bg-white group w-max rounded-full bg-emerald-300 px-5 text-slate-900"
                  >
                    <Link
                      className="text-base font-semibold text-slate-900"
                      href={route.href}
                    >
                      {route.title}
                    </Link>
                  </Button>
                ) : (
                  <span
                    className="text-base font-light text-slate-200 hover:text-white cursor-pointer select-none"
                    key={route.href}
                    onClick={() => {
                      scrollIntoView(route.href);
                      setIsMobileOpen(false);
                    }}
                  >
                    {route.title}
                  </span>
                ),
              )}
            </div>
          </aside>
        )}
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-[#0b0f14]/70 backdrop-blur-lg">
      <div className="flex h-16 items-center px-6 max-w-screen-xl mx-auto">
        <Link
          className="flex items-center gap-2 text-white"
          href="/"
          aria-label="FlowScrape home"
        >
          <ZapIcon className="h-7 w-7 text-emerald-300" />
          <span className="text-sm font-semibold">FlowScrape</span>
        </Link>
        <nav
          className="ml-auto flex items-center gap-6 text-sm"
          aria-label="Primary navigation"
        >
          {headerRoutes.map((route) =>
            route?.button ? (
              <Link
                className="text-sm font-medium"
                href={route.href}
                key={route.href}
              >
                <Button className="rounded-full bg-emerald-300 px-5 text-sm font-semibold text-slate-900 hover:bg-emerald-200">
                  {route.title}
                </Button>
              </Link>
            ) : (
              <button
                className="text-sm font-medium text-slate-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                key={route.href}
                onClick={() => {
                  scrollIntoView(route.href);
                }}
              >
                {route.title}
              </button>
            ),
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
