"use client";
import React, { Suspense } from "react";
import {
  GlowingBeam,
  StaggeredContainer,
  StaggeredItem,
} from "@/components/accernity-ui/Animations";
import { pricingPlans } from "@/lib/data";
import { cn } from "@/lib/utils";
import { ArrowRightIcon, ChevronRightIcon, Bot, Zap, Code, Shield } from "lucide-react";
import { FeaturesSection } from "./_components/Feature";
import { FeaturesGradient } from "./_components/FeaturesGradient";
import { HoverEffect } from "@/components/accernity-ui/CardHover";
import Link from "next/link";
import Navbar from "./_components/Navbar";
import { motion } from "framer-motion";
import { Fraunces } from "next/font/google";
import { Marquee } from "./_components/Marquee";
import { BentoGrid, BentoGridItem } from "./_components/BentoGrid";
import { 
  Cloud, 
  Database, 
  Lock, 
  Activity, 
  Cpu, 
  Share2 
} from "lucide-react";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

// Lazy load Spline to avoid SSR issues
const Spline = React.lazy(() => import("@splinetool/react-spline"));

export default function HomeLandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground selection:bg-primary/20 selection:text-primary">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>
      
      {/* Modern Lyzr-style dark copper glows */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-44 -top-24 h-[800px] w-[800px] rounded-full bg-[radial-gradient(circle,rgba(115,64,45,0.2),transparent_60%)] blur-3xl" />
        <div className="absolute right-[-10%] top-[20%] h-[600px] w-[600px] rounded-full bg-[radial-gradient(circle,rgba(163,94,71,0.15),transparent_60%)] blur-3xl" />
        <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.04] mix-blend-overlay" />
      </div>

      <Navbar />

      <main id="main" className="relative z-10">
        {/* HERO SECTION */}
        <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-32">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 lg:grid-cols-2 lg:items-center">
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="flex flex-col gap-8 z-20"
            >
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-muted/50 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-md">
                I'm a Developer
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">ENTERPRISE AI AGENT PLATFORM</span>
                <h1 className={cn("text-5xl font-medium tracking-tight text-foreground sm:text-6xl lg:text-[5rem] leading-[1.1]", fraunces.className)}>
                  Take your web scraping<br/>
                  <span className="italic text-[#b36c53] font-light">to production, faster.</span>
                </h1>
              </div>

              <p className="max-w-xl text-lg text-muted-foreground leading-relaxed">
                Build, run, and scale complex web scraping pipelines entirely through natural language. No coding required. Enterprise-grade reliability out of the box.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/sign-in"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:scale-105 hover:bg-primary/90"
                >
                  Talk to Us
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>

              <div className="flex items-center gap-6 text-sm font-medium text-muted-foreground pt-4">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span>SOC2 Certified</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-primary" />
                  <span>99.9% Uptime</span>
                </div>
              </div>
            </motion.div>

            {/* 3D SPLINE SCENE */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.2, delay: 0.2 }}
              className="relative h-[400px] w-full lg:h-[600px] z-10"
            >
              <div className="absolute inset-0 bg-gradient-to-tr from-[#b36c53]/15 to-[#6a5149]/15 rounded-full blur-[100px] animate-pulse" />
              <Suspense fallback={<div className="w-full h-full flex items-center justify-center text-muted-foreground animate-pulse">Loading 3D Experience...</div>}>
                <Spline scene="https://prod.spline.design/6Wq1Q7YGyM-iab9i/scene.splinecode" />
              </Suspense>
            </motion.div>
          </div>
        </section>

        {/* LOGO CLOUD / MARQUEE */}
        <section className="border-y border-border/50 bg-muted/20 py-10 overflow-hidden relative">
          <div className="absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-background to-transparent z-10" />
          <div className="absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-background to-transparent z-10" />
          <div className="mx-auto max-w-7xl px-6 text-center z-20 relative">
            <p className="text-sm font-medium text-muted-foreground mb-8 tracking-[0.1em]">CONNECTS WITH YOUR ENTIRE STACK</p>
          </div>
          <Marquee className="opacity-70 grayscale transition-all hover:grayscale-0" pauseOnHover>
             <div className="flex items-center gap-2 mx-8"><Cloud className="h-8 w-8 text-foreground" /><span className="text-xl font-bold">AWS</span></div>
             <div className="flex items-center gap-2 mx-8"><Database className="h-8 w-8 text-foreground" /><span className="text-xl font-bold">Azure</span></div>
             <div className="flex items-center gap-2 mx-8"><Bot className="h-8 w-8 text-foreground" /><span className="text-xl font-bold">OpenAI</span></div>
             <div className="flex items-center gap-2 mx-8"><Code className="h-8 w-8 text-foreground" /><span className="text-xl font-bold">Anthropic</span></div>
             <div className="flex items-center gap-2 mx-8"><Shield className="h-8 w-8 text-foreground" /><span className="text-xl font-bold">Pinecone</span></div>
             <div className="flex items-center gap-2 mx-8"><Zap className="h-8 w-8 text-foreground" /><span className="text-xl font-bold">Databricks</span></div>
          </Marquee>
        </section>

        {/* HOW IT WORKS / FEATURES */}
        <SectionWrapper
          id="howItWorks"
          primaryTitle="Intelligent"
          secondaryTitle="Automation"
          description="A guided AI architecture that places every node exactly where it should live, handling edge cases automatically."
        >
          <FeaturesGradient />
        </SectionWrapper>

        {/* BENTO GRID CAPABILITIES */}
        <SectionWrapper
          id="capabilities"
          primaryTitle="Platform"
          secondaryTitle="Capabilities"
          description="Everything you need to build, deploy, and observe enterprise AI agents."
        >
          <BentoGrid className="max-w-5xl mx-auto md:auto-rows-[20rem]">
            <BentoGridItem
              title="Agent Framework"
              description="A robust, typed framework for building autonomous agents that can plan, execute, and self-reflect."
              header={<div className="flex flex-1 w-full h-full min-h-[6rem] rounded-xl bg-gradient-to-br from-muted to-muted/50 border border-border/50 items-center justify-center"><Cpu className="h-12 w-12 text-primary" /></div>}
              className="md:col-span-2"
              icon={<Bot className="h-4 w-4 text-primary" />}
            />
            <BentoGridItem
              title="Enterprise Security"
              description="SOC2 compliant infrastructure with role-based access control and data residency guarantees."
              header={<div className="flex flex-1 w-full h-full min-h-[6rem] rounded-xl bg-gradient-to-br from-muted to-muted/50 border border-border/50 items-center justify-center"><Lock className="h-12 w-12 text-primary" /></div>}
              className="md:col-span-1"
              icon={<Shield className="h-4 w-4 text-primary" />}
            />
            <BentoGridItem
              title="Observability"
              description="Real-time tracing, logging, and performance metrics for every agent action and LLM call."
              header={<div className="flex flex-1 w-full h-full min-h-[6rem] rounded-xl bg-gradient-to-br from-muted to-muted/50 border border-border/50 items-center justify-center"><Activity className="h-12 w-12 text-primary" /></div>}
              className="md:col-span-1"
              icon={<Activity className="h-4 w-4 text-primary" />}
            />
            <BentoGridItem
              title="Seamless Orchestration"
              description="Coordinate hundreds of agents in parallel with built-in state management and fault tolerance."
              header={<div className="flex flex-1 w-full h-full min-h-[6rem] rounded-xl bg-gradient-to-br from-muted to-muted/50 border border-border/50 items-center justify-center"><Share2 className="h-12 w-12 text-primary" /></div>}
              className="md:col-span-2"
              icon={<Zap className="h-4 w-4 text-primary" />}
            />
          </BentoGrid>
        </SectionWrapper>

        {/* PRICING */}
        <SectionWrapper
          id="pricing"
          className="w-full py-24"
          primaryTitle="Transparent"
          secondaryTitle="Pricing"
          description="Predictable credit-based plans that scale infinitely with your data volume."
        >
          <div className="flex w-full flex-wrap gap-6 justify-center">
            <HoverEffect items={[...pricingPlans]} />
          </div>
        </SectionWrapper>

        {/* CTA */}
        <SectionWrapper
          className="text-center py-32"
          description=""
        >
          <div className="relative rounded-[2rem] border border-border bg-gradient-to-b from-muted/50 to-background p-12 lg:p-20 shadow-2xl overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(179,108,83,0.08),transparent_50%)]" />
            <StaggeredContainer className="relative z-10 space-y-8">
              <StaggeredItem>
                <h2 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                  Ready to orchestrate your data?
                </h2>
              </StaggeredItem>
              <StaggeredItem>
                <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                  Join thousands of developers using FlowScrape to instrument scraping at scale with auditable visual workflows and AI assistance. No credit card required.
                </p>
              </StaggeredItem>
              <StaggeredItem>
                <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center pt-4">
                  <Link
                    className="rounded-full bg-primary px-8 py-4 text-sm font-semibold text-primary-foreground shadow-lg transition-all hover:scale-105 hover:bg-primary/90"
                    href="/sign-in"
                  >
                    Start with 200 Free Credits
                  </Link>
                  <Link
                    className="rounded-full border border-border bg-background px-8 py-4 text-sm font-medium text-foreground transition-all hover:bg-muted"
                    href="#scrapingFeatures"
                  >
                    Explore documentation
                  </Link>
                </div>
              </StaggeredItem>
            </StaggeredContainer>
          </div>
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
        "box-border mx-auto flex max-w-7xl scroll-mt-24 flex-col items-center justify-center gap-6 px-6 py-20 text-center",
        className,
      )}
      id={id}
    >
      {(primaryTitle || secondaryTitle) && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
        >
          <span className="text-foreground">{primaryTitle}</span>{" "}
          <span className="text-primary">{secondaryTitle}</span>
        </motion.div>
      )}
      {description && (
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="max-w-2xl text-lg text-muted-foreground"
        >
          {description}
        </motion.p>
      )}
      <div className="w-full mt-8">
        {children}
      </div>
    </section>
  );
}
