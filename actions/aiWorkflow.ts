"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { WorkflowStatus } from "@/lib/types";
import { generateWorkflowFromPrompt } from "@/lib/workflow/ai/generator";
import { revalidatePath } from "next/cache";

/**
 * Phase 1 — instant.
 * Creates an empty workflow in the DB and returns its ID immediately.
 * The editor opens, then calls applyAiGeneration() in the background.
 */
export async function createBlankWorkflow(name: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");
  if (!name?.trim()) throw new Error("Workflow name is required");

  console.log(`[SERVER createBlankWorkflow] called — name="${name}" userId=${userId}`);

  try {
    const workflow = await prisma.workflow.create({
      data: {
        userId,
        name: name.trim(),
        status: WorkflowStatus.DRAFT,
        definition: JSON.stringify({ nodes: [], edges: [] }),
      },
    });
    console.log(`[SERVER createBlankWorkflow] ✅ created id=${workflow.id}`);
    revalidatePath("/workflows");
    return { workflowId: workflow.id };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    console.error(`[SERVER createBlankWorkflow] ❌ DB error code=${code}`, err);
    if (code === "P2002") {
      throw new Error(
        `A workflow named "${name.trim()}" already exists. Please choose a different name.`,
      );
    }
    throw err;
  }
}

/**
 * Phase 2 — slow (20-60 s).
 * Runs Gemini, updates the workflow definition, returns node/edge data
 * so the client can animate nodes into the ReactFlow canvas.
 */
export async function applyAiGeneration(workflowId: string, prompt: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");
  if (!prompt?.trim()) throw new Error("Prompt is required");

  console.log(`[SERVER applyAiGeneration] called — workflowId=${workflowId} prompt="${prompt.slice(0,60)}..."`);

  let generated;
  try {
    generated = await generateWorkflowFromPrompt(prompt.trim());
  } catch (genErr) {
    console.error("[SERVER applyAiGeneration] ❌ Gemini generation failed:", genErr);
    throw genErr;
  }

  console.log(`[SERVER applyAiGeneration] Gemini returned ${generated.nodes.length} nodes, ${generated.edges.length} edges`);

  try {
    await prisma.workflow.update({
      where: { id: workflowId, userId },
      data: {
        description: generated.description,
        definition: JSON.stringify({
          nodes: generated.nodes,
          edges: generated.edges,
        }),
      },
    });
  } catch (dbErr) {
    console.error("[SERVER applyAiGeneration] ❌ DB update failed:", dbErr);
    throw dbErr;
  }

  console.log(`[SERVER applyAiGeneration] ✅ Saved ${generated.nodes.length} nodes for workflow ${workflowId}`);
  revalidatePath(`/workflow/editor/${workflowId}`);
  return {
    nodes: generated.nodes,
    edges: generated.edges,
    description: generated.description,
  };
}
