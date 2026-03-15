"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { WorkflowStatus } from "@/lib/types";
import { revalidatePath } from "next/cache";

export async function getPublicTemplates(category?: string) {
  return prisma.workflowTemplate.findMany({
    where: { isPublic: true, ...(category ? { category } : {}) },
    orderBy: [{ usageCount: "desc" }, { createdAt: "desc" }],
    include: { ratings: true },
    take: 60,
  });
}

export async function getMyTemplates() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");
  return prisma.workflowTemplate.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { ratings: true },
  });
}

export async function publishWorkflowAsTemplate({
  workflowId,
  isPublic,
  category,
}: {
  workflowId: string;
  isPublic: boolean;
  category: string;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId, userId },
  });
  if (!workflow) throw new Error("Workflow not found");

  const existing = await prisma.workflowTemplate.findFirst({
    where: { userId, name: workflow.name },
  });

  if (existing) {
    await prisma.workflowTemplate.update({
      where: { id: existing.id },
      data: {
        definition: workflow.definition,
        description: workflow.description ?? undefined,
        isPublic,
        category,
      },
    });
  } else {
    await prisma.workflowTemplate.create({
      data: {
        userId,
        name: workflow.name,
        description: workflow.description,
        definition: workflow.definition,
        isPublic,
        category,
      },
    });
  }

  revalidatePath("/marketplace");
}

export async function forkTemplate(templateId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  const template = await prisma.workflowTemplate.findUnique({
    where: { id: templateId },
  });
  if (!template) throw new Error("Template not found");

  const workflow = await prisma.workflow.create({
    data: {
      userId,
      name: `${template.name} (fork)`,
      description: template.description,
      definition: template.definition,
      status: WorkflowStatus.DRAFT,
    },
  });

  await prisma.workflowTemplate.update({
    where: { id: templateId },
    data: { forkCount: { increment: 1 }, usageCount: { increment: 1 } },
  });

  revalidatePath("/workflows");
  return { workflowId: workflow.id };
}

export async function rateTemplate({
  templateId,
  rating,
  comment,
}: {
  templateId: string;
  rating: number;
  comment?: string;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  await prisma.templateRating.upsert({
    where: { userId_templateId: { userId, templateId } },
    update: { rating, comment },
    create: { userId, templateId, rating, comment },
  });

  revalidatePath("/marketplace");
}

export async function deleteTemplate(templateId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");
  await prisma.workflowTemplate.delete({ where: { id: templateId, userId } });
  revalidatePath("/marketplace");
}
