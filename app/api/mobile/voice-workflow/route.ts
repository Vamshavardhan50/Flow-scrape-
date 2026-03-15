import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { generateWorkflowFromPrompt } from "@/lib/workflow/ai/generator";
import prisma from "@/lib/prisma";
import { WorkflowStatus } from "@/lib/types";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { transcript, name } = (await req.json()) as {
      transcript: string;
      name?: string;
    };

    if (!transcript?.trim()) {
      return NextResponse.json(
        { error: "Transcript is required" },
        { status: 400 },
      );
    }

    const generated = await generateWorkflowFromPrompt(transcript);

    const workflow = await prisma.workflow.create({
      data: {
        userId,
        name: name?.trim() || "Voice Workflow",
        description: generated.description,
        definition: JSON.stringify({
          nodes: generated.nodes,
          edges: generated.edges,
        }),
        status: WorkflowStatus.DRAFT,
      },
    });

    return NextResponse.json({
      workflowId: workflow.id,
      description: generated.description,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Failed to generate workflow";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
