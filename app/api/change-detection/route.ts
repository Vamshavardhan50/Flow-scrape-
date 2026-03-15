import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createHash } from "crypto";

// Called by an external cron (e.g. Vercel Cron or cron-job.org) every hour
// Secured by same API_SECRET as the workflow execute endpoint
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const secret = process.env.API_SECRET;

  if (
    !secret ||
    !authHeader ||
    !timingSafeEqual(authHeader.replace("Bearer ", ""), secret)
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const jobs = await prisma.changeDetectionJob.findMany({
    where: {
      enabled: true,
      OR: [
        { lastChecked: null },
        {
          lastChecked: {
            lte: new Date(now.getTime() - 3600 * 1000), // at least 1 hour ago (minimum)
          },
        },
      ],
    },
    take: 20, // process in batches
  });

  let checked = 0;
  let changed = 0;

  for (const job of jobs) {
    try {
      // Filter by individual checkInterval
      if (job.lastChecked) {
        const elapsed = (now.getTime() - job.lastChecked.getTime()) / 1000;
        if (elapsed < job.checkInterval) continue;
      }

      const html = await fetchPage(job.url);
      const content = job.selector
        ? extractBySelector(html, job.selector)
        : html;

      const fingerprint = hash(content);
      checked++;

      const prevFingerprint = job.fingerprint;
      await prisma.changeDetectionJob.update({
        where: { id: job.id },
        data: { fingerprint, lastChecked: now },
      });

      if (prevFingerprint && prevFingerprint !== fingerprint) {
        changed++;
        await prisma.changeDetectionJob.update({
          where: { id: job.id },
          data: { lastChanged: now },
        });

        // Create notification for user
        await prisma.notification.create({
          data: {
            userId: job.userId,
            title: "Website changed detected",
            message: `Content at ${truncate(job.url, 60)} has changed.`,
            type: "info",
            workflowId: job.workflowId,
          },
        });
      }
    } catch (err) {
      console.error(`Change detection failed for job ${job.id}:`, err);
    }
  }

  return NextResponse.json({ checked, changed });
}

async function fetchPage(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "FlowScrape-ChangeDetector/1.0",
    },
    signal: AbortSignal.timeout(10_000),
  });
  return res.text();
}

function hash(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

// Minimal selector extraction without Puppeteer (just text content patterns)
function extractBySelector(html: string, selector: string): string {
  // Extract all text between tags matching the selector class/id
  // A lightweight approach: extract class- or id-based content
  const classMatch = selector.match(/\.([a-zA-Z0-9_-]+)/);
  const idMatch = selector.match(/#([a-zA-Z0-9_-]+)/);
  const tagMatch = selector.match(/^([a-zA-Z]+)$/);

  let pattern: RegExp | null = null;
  if (idMatch) {
    pattern = new RegExp(`id=["']${idMatch[1]}["'][^>]*>([\\s\\S]*?)<\\/`, "g");
  } else if (classMatch) {
    pattern = new RegExp(
      `class=["'][^"']*${classMatch[1]}[^"']*["'][^>]*>([\\s\\S]*?)<\\/`,
      "g",
    );
  } else if (tagMatch) {
    pattern = new RegExp(
      `<${tagMatch[1]}[^>]*>([\\s\\S]*?)<\\/${tagMatch[1]}>`,
      "g",
    );
  }

  if (!pattern) return html;

  const matches: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(html)) !== null) {
    matches.push(m[1].replace(/<[^>]*>/g, "").trim());
  }
  return matches.join("\n") || html;
}

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n) + "..." : s;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
