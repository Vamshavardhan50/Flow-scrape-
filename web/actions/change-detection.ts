"use server";

import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

export async function getChangeDetectionJobs(workflowId?: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  return prisma.changeDetectionJob.findMany({
    where: { userId, ...(workflowId ? { workflowId } : {}) },
    orderBy: { createdAt: "desc" },
  });
}

export async function createChangeDetectionJob({
  workflowId,
  url,
  selector,
  checkInterval,
}: {
  workflowId: string;
  url: string;
  selector?: string;
  checkInterval?: number;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId, userId },
  });
  if (!workflow) throw new Error("Workflow not found");

  const job = await prisma.changeDetectionJob.create({
    data: {
      userId,
      workflowId,
      url,
      selector: selector ?? null,
      checkInterval: checkInterval ?? 3600,
      enabled: true,
    },
  });

  revalidatePath("/workflows");
  return job;
}

export async function toggleChangeDetectionJob(jobId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  const job = await prisma.changeDetectionJob.findUnique({
    where: { id: jobId, userId },
  });
  if (!job) throw new Error("Job not found");

  await prisma.changeDetectionJob.update({
    where: { id: jobId },
    data: { enabled: !job.enabled },
  });

  revalidatePath("/workflows");
}

export async function deleteChangeDetectionJob(jobId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  await prisma.changeDetectionJob.delete({
    where: { id: jobId, userId },
  });

  revalidatePath("/workflows");
}
