"use server";

import { auth } from "@clerk/nextjs/server";
import { createHash } from "crypto";
import prisma from "@/lib/prisma";

export async function getWorkflowApiUrl(workflowId: string): Promise<string> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  // verify the workflow belongs to the user
  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId, userId },
    select: { id: true },
  });
  if (!workflow) throw new Error("Workflow not found");

  const apiKey = createHash("sha256")
    .update(workflowId + (process.env.API_SECRET ?? ""))
    .digest("hex")
    .slice(0, 32);

  return apiKey;
}
