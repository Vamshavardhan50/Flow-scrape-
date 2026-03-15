import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import React from "react";
import Editor from "../../_components/Editor";

async function WorkflowEditorPage({
  params,
  searchParams,
}: {
  params: { workflowId: string };
  searchParams: { ai?: string; prompt?: string };
}) {
  const { workflowId } = params;

  const { userId } = await auth();

  if (!userId) {
    return <div>Unauthenticated</div>;
  }

  const workflow = await prisma.workflow.findUnique({
    where: {
      id: workflowId,
      userId,
    },
  });

  if (!workflow) {
    return <div>Workflow not found</div>;
  }

  // Passed to FlowEditor to trigger AI generation on first load
  // Next.js App Router already decodes searchParams values
  const aiPrompt =
    searchParams.ai === "1" && searchParams.prompt
      ? searchParams.prompt
      : null;

  return <Editor workflow={workflow} aiPrompt={aiPrompt} />;
}

export default WorkflowEditorPage;
