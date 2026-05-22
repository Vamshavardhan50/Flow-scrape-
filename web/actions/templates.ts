"use server";

import prisma from "@/lib/prisma";
import { WorkflowStatus } from "@/lib/types";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

export async function getPublicTemplates(category?: string) {
  return prisma.workflowTemplate.findMany({
    where: {
      isPublic: true,
      ...(category && category !== "all" ? { category } : {}),
    },
    include: {
      _count: { select: { ratings: true } },
    },
    orderBy: [{ forkCount: "desc" }, { createdAt: "desc" }],
    take: 50,
  });
}

export async function getMyTemplates() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  return prisma.workflowTemplate.findMany({
    where: { userId },
    include: { _count: { select: { ratings: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function publishWorkflowAsTemplate({
  workflowId,
  name,
  description,
  category,
  isPublic,
}: {
  workflowId: string;
  name: string;
  description?: string;
  category: string;
  isPublic: boolean;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId, userId },
  });
  if (!workflow) throw new Error("Workflow not found");

  const template = await prisma.workflowTemplate.create({
    data: {
      userId,
      name,
      description: description ?? workflow.description ?? "",
      category,
      definition: workflow.definition,
      isPublic,
    },
  });

  revalidatePath("/marketplace");
  return template;
}

export async function forkTemplate(templateId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  const template = await prisma.workflowTemplate.findUnique({
    where: { id: templateId },
  });
  if (!template) throw new Error("Template not found");
  if (!template.isPublic && template.userId !== userId) {
    throw new Error("Template is private");
  }

  // Increment fork count
  await prisma.workflowTemplate.update({
    where: { id: templateId },
    data: { forkCount: { increment: 1 } },
  });

  const workflow = await prisma.workflow.create({
    data: {
      userId,
      name: `${template.name} (fork)`,
      description: template.description ?? "",
      definition: template.definition,
      status: WorkflowStatus.DRAFT,
    },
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

  if (rating < 1 || rating > 5) throw new Error("Rating must be 1-5");

  await prisma.templateRating.upsert({
    where: { userId_templateId: { userId, templateId } },
    create: { userId, templateId, rating, comment },
    update: { rating, comment },
  });

  revalidatePath("/marketplace");
}

export async function deleteTemplate(templateId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  await prisma.workflowTemplate.delete({
    where: { id: templateId, userId },
  });

  revalidatePath("/marketplace");
}

export async function searchTemplates(query: string, category?: string) {
  return prisma.workflowTemplate.findMany({
    where: {
      isPublic: true,
      ...(category && category !== "all" ? { category } : {}),
      OR: [{ name: { contains: query } }, { description: { contains: query } }],
    },
    include: { _count: { select: { ratings: true } } },
    orderBy: { forkCount: "desc" },
    take: 30,
  });
}
