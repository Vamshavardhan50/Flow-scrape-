"use client";
import {
  GlowingBeam,
  StaggeredContainer,
  StaggeredItem,
} from "@/components/accernity-ui/Animations";
import { TypewriterEffectSmooth } from "@/components/accernity-ui/TypeWriterEffect";
import { Button } from "@/components/ui/button";
import { pricingPlans, typeWriterWords } from "@/lib/data";
import { cn } from "@/lib/utils";
import { ArrowRightIcon, ChevronRightIcon } from "lucide-react";
import { FeaturesSection } from "./_components/Feature";
import { FeaturesGradient } from "./_components/FeaturesGradient";

import { HoverEffect } from "@/components/accernity-ui/CardHover";
import Link from "next/link";
import Navbar from "./_components/Navbar";
import { Fraunces, Space_Grotesk } from "next/font/google";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export default function HomeLandingPage() {
  return (
    <div
      className={cn(
        "relative min-h-screen overflow-hidden bg-[#0b0f14] text-slate-100 selection:bg-amber-400 selection:text-black",
        spaceGrotesk.className,
      )}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:text-slate-900"
      >
        Skip to content
      </a>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-40 -top-32 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.35),transparent_65%)] blur-3xl" />
        <div className="absolute right-[-120px] top-24 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(251,146,60,0.35),transparent_65%)] blur-3xl" />
        <div className="absolute bottom-[-200px] left-1/3 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.25),transparent_70%)] blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(15,23,42,0.9),rgba(2,6,23,0.96))]" />
        <div className="absolute inset-0 bg-grid-aurora opacity-30" />
      </div>
      <Navbar />
      <main id="main" className="relative">
        <section className="relative pt-20 pb-16">
          <GlowingBeam className="opacity-70" color="emerald" />
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div className="flex flex-col gap-6">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.2em] text-emerald-200">
                Autonomous scraping studio
              </div>

              <h1
                className={cn(
                  "text-4xl font-semibold leading-tight text-white sm:text-5xl lg:text-6xl",
                  fraunces.className,
                )}
              >
                Build workflows with{" "}
                <span className="animate-text-glow bg-[linear-gradient(90deg,#6ee7b7,#7dd3fc,#fde68a,#6ee7b7)] bg-[length:200%_200%] bg-clip-text text-transparent">
                  FlowScrape
                </span>{" "}
                and ship data in minutes.
              </h1>

              <p className="max-w-xl text-base text-slate-300 sm:text-lg">
                A dynamic, AI-guided workflow canvas that animates every step.
                Launch browsers, extract data, and ship results to your stack
                without writing code.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Button className="rounded-full bg-emerald-300 px-6 py-6 text-sm font-semibold text-slate-900 hover:bg-emerald-200">
                  <Link
                    href="/sign-in"
                    className="flex items-center gap-2"
                    aria-label="Get started with FlowScrape"
                  >
                    Get started
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="rounded-full border-white/20 px-6 py-6 text-sm text-white hover:border-white/40 hover:bg-white/5"
                >
                  <Link
                    href="#pricing"
                    className="flex items-center gap-2"
                    aria-label="Jump to pricing"
                  >
                    View pricing
                    <ChevronRightIcon className="h-4 w-4" />
                  </Link>
                </Button>
              </div>

              <div className="flex flex-wrap gap-6 text-xs text-slate-400">
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">
                  200 free credits for new accounts
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">
                  GDPR-friendly audit trails
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">
                  Real-time execution telemetry
                </span>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 rounded-[32px] bg-gradient-to-br from-emerald-500/30 via-sky-500/30 to-amber-400/40 blur-2xl" />
              <div className="relative rounded-[28px] border border-white/10 bg-white/5 p-6 shadow-[0_30px_120px_rgba(15,23,42,0.55)]">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="rounded-full bg-white/10 px-3 py-1">
                    Live canvas
                  </span>
                  <span className="text-emerald-200">Streaming nodes...</span>
                </div>
                <div className="mt-6 grid gap-4">
                  <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-950/80 to-slate-900/60 p-4">
                    <p className="text-xs text-slate-400">Launch browser</p>
                    <p className="text-sm text-white">
                      https://partner-catalog.com
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs text-slate-400">Extract listing</p>
                      <p className="text-sm text-white">.card__title</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs text-slate-400">AI normalize</p>
                      <p className="text-sm text-white">Standardize fields</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-gradient-to-r from-emerald-400/20 via-sky-400/20 to-transparent p-4">
                    <p className="text-xs text-slate-300">Webhook delivery</p>
                    <p className="text-sm text-white">POST /api/ingest</p>
                  </div>
                </div>
                <TypewriterEffectSmooth
                  words={typeWriterWords}
                  className="mt-6 text-left"
                  cursorClassName="bg-emerald-300"
                />
              </div>
            </div>
          </div>
        </section>

        <SectionWrapper
          id="howItWorks"
          primaryTitle="How"
          secondaryTitle="It Works"
          description="A guided AI plan that places every node exactly where it should live."
        >
          <FeaturesGradient />
        </SectionWrapper>

        <SectionWrapper
          id="scrapingFeatures"
          primaryTitle="Workflow"
          secondaryTitle="Capabilities"
          description="Every node is wired for reliability, observability, and fast iteration."
        >
          <FeaturesSection />
        </SectionWrapper>

        <SectionWrapper
          id="pricing"
          className="w-full py-12 md:py-24 lg:py-32"
          primaryTitle="Simple"
          secondaryTitle="Pricing"
          description="Transparent credit-based plans that scale with your scraping volume."
        >
          <div className="flex w-full flex-wrap gap-5">
            <HoverEffect items={[...pricingPlans]} />
          </div>
        </SectionWrapper>

        <SectionWrapper
          className="text-center"
          description="No credit card required. Start with 200 free credits."
        >
          <StaggeredContainer className="space-y-6">
            <StaggeredItem>
              <h2
                className={cn(
                  "text-3xl font-semibold tracking-tight text-white sm:text-5xl",
                  fraunces.className,
                )}
              >
                Ready to ship your next dataset?
              </h2>
            </StaggeredItem>
            <StaggeredItem>
              <p className="mx-auto max-w-[620px] text-sm text-slate-300 sm:text-lg">
                Join teams using FlowScrape to instrument scraping at scale with
                auditable workflows and AI assist.
              </p>
            </StaggeredItem>
            <StaggeredItem>
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                <Link
                  className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
                  href="/sign-in"
                >
                  Start building
                </Link>
                <Link
                  className="rounded-full border border-white/20 px-5 py-2 text-sm text-white transition hover:border-white/40 hover:bg-white/5"
                  href="#scrapingFeatures"
                >
                  Explore features
                </Link>
              </div>
            </StaggeredItem>
          </StaggeredContainer>
        </SectionWrapper>
      </main>
    </div>
  );
}

function SectionWrapper({
  children,
  className,
  id,
  primaryTitle,
  secondaryTitle,
  description,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
  primaryTitle?: string;
  secondaryTitle?: string;
  description?: string;
}) {
  return (
    <section
      className={cn(
        "flex flex-col items-center justify-center gap-4 py-12 text-center box-border max-w-screen-xl mx-auto scroll-mt-[100px] px-6 md:px-10",
        className,
      )}
      id={id}
    >
      {(primaryTitle || secondaryTitle) && (
        <div className="text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">
          <span className="text-emerald-200">{primaryTitle}</span>{" "}
          <span>{secondaryTitle}</span>
        </div>
      )}
      {description && (
        <p className="max-w-2xl text-sm text-slate-300 sm:text-base">
          {description}
        </p>
      )}
      {children}
    </section>
  );
}
