import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { WorkflowStatus } from "@/lib/types";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const template = await prisma.workflowTemplate.findFirst({
    where: { id: params.id, isPublic: true },
  });

  if (!template) {
    return NextResponse.json({ error: "Template not found" }, { status: 404 });
  }

  const workflow = await prisma.workflow.create({
    data: {
      userId,
      name: `${template.name} (copy)`,
      description: template.description ?? undefined,
      definition: template.definition,
      status: WorkflowStatus.DRAFT,
    },
  });

  // Increment forkCount
  await prisma.workflowTemplate.update({
    where: { id: params.id },
    data: { forkCount: { increment: 1 } },
  });

  return NextResponse.json({ workflowId: workflow.id });
}
