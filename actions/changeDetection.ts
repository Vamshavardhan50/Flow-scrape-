"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import * as cheerio from "cheerio";

export async function getChangeDetectionJobs() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");
  return prisma.changeDetectionJob.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createChangeDetectionJob(data: {
  workflowId: string;
  url: string;
  selector?: string;
  checkInterval?: number;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  // "none" is sent when the user picks no workflow
  const resolvedWorkflowId = data.workflowId === "none" ? "" : data.workflowId;

  const job = await prisma.changeDetectionJob.create({
    data: {
      userId,
      workflowId: resolvedWorkflowId,
      url: data.url,
      selector: data.selector,
      checkInterval: data.checkInterval ?? 3600,
    },
  });

  revalidatePath("/change-detection");
  return job;
}

export async function toggleChangeDetectionJob(id: string, enabled: boolean) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");
  await prisma.changeDetectionJob.update({
    where: { id, userId },
    data: { enabled },
  });
  revalidatePath("/change-detection");
}

export async function deleteChangeDetectionJob(id: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");
  await prisma.changeDetectionJob.deleteMany({ where: { id, userId } });
  revalidatePath("/change-detection");
}

function buildFingerprint(html: string, selector?: string): string {
  const $ = cheerio.load(html);
  if (selector) {
    const elements = $(selector);
    if (elements.length > 0) {
      return elements
        .map((_, el) => $(el).text().trim())
        .get()
        .join("|")
        .slice(0, 2000);
    }
  }
  // Fallback: hash title + first 5 h1/h2/p text nodes
  const texts: string[] = [];
  $("title, h1, h2, p")
    .slice(0, 5)
    .each((_, el) => {
      texts.push($(el).text().trim().slice(0, 200));
    });
  return texts.join("|");
}

export async function checkJobForChanges(jobId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  const job = await prisma.changeDetectionJob.findUnique({
    where: { id: jobId, userId },
  });
  if (!job) throw new Error("Job not found");

  let html = "";
  try {
    const res = await fetch(job.url, {
      headers: { "User-Agent": "FlowScrape-Monitor/1.0" },
      signal: AbortSignal.timeout(15_000),
    });
    html = await res.text();
  } catch {
    return { changed: false, error: "Failed to fetch URL" };
  }

  const newFingerprint = buildFingerprint(html, job.selector ?? undefined);
  const changed =
    job.fingerprint !== null && job.fingerprint !== newFingerprint;

  await prisma.changeDetectionJob.update({
    where: { id: jobId },
    data: {
      fingerprint: newFingerprint,
      lastChecked: new Date(),
      ...(changed ? { lastChanged: new Date() } : {}),
    },
  });

  if (changed) {
    await prisma.notification.create({
      data: {
        userId,
        title: "Website change detected",
        message: `The monitored page "${job.url}" has changed.`,
        type: "warning",
        workflowId: job.workflowId,
      },
    });
  }

  revalidatePath("/change-detection");
  return { changed, fingerprint: newFingerprint };
}

// Called by the cron endpoint to check all due jobs
export async function runDueChangeDetectionChecks() {
  const now = new Date();
  const jobs = await prisma.changeDetectionJob.findMany({
    where: {
      enabled: true,
      OR: [
        { lastChecked: null },
        {
          lastChecked: {
            lt: new Date(
              now.getTime() -
                // Use checkInterval seconds
                1000, // We'll filter in JS below
            ),
          },
        },
      ],
    },
  });

  const due = jobs.filter((job) => {
    if (!job.lastChecked) return true;
    const msSinceCheck = now.getTime() - job.lastChecked.getTime();
    return msSinceCheck >= job.checkInterval * 1000;
  });

  const results = await Promise.allSettled(
    due.map((job) =>
      prisma.changeDetectionJob
        .findUnique({ where: { id: job.id } })
        .then(async (j) => {
          if (!j) return;
          let html = "";
          try {
            const res = await fetch(j.url, {
              headers: { "User-Agent": "FlowScrape-Monitor/1.0" },
              signal: AbortSignal.timeout(15_000),
            });
            html = await res.text();
          } catch {
            return;
          }
          const newFingerprint = buildFingerprint(
            html,
            j.selector ?? undefined,
          );
          const changed =
            j.fingerprint !== null && j.fingerprint !== newFingerprint;

          await prisma.changeDetectionJob.update({
            where: { id: j.id },
            data: {
              fingerprint: newFingerprint,
              lastChecked: new Date(),
              ...(changed ? { lastChanged: new Date() } : {}),
            },
          });

          if (changed) {
            await prisma.notification.create({
              data: {
                userId: j.userId,
                title: "Website change detected",
                message: `"${j.url}" has changed.`,
                type: "warning",
                workflowId: j.workflowId,
              },
            });
          }
        }),
    ),
  );

  return { checked: due.length };
}
