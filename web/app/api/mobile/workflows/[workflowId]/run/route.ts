import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { WorkflowExecutionTrigger } from "@/lib/types";
import { flowToExecutionPlan } from "@/lib/workflow/executionPlan";
import { executionQueue } from "@/lib/backend/execution-queue";

export async function POST(
  req: NextRequest,
  { params }: { params: { workflowId: string } },
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const workflow = await prisma.workflow.findUnique({
      where: { id: params.workflowId, userId },
    });

    if (!workflow) {
      return NextResponse.json(
        { error: "Workflow not found" },
        { status: 404 },
      );
    }

    // Build execution plan from definition
    const flowDef = JSON.parse(workflow.definition);
    const { executionPlan, error } = flowToExecutionPlan(
      flowDef.nodes ?? [],
      flowDef.edges ?? [],
    );

    if (error || !executionPlan) {
      return NextResponse.json(
        {
          error: "Workflow has validation errors — fix it in the editor first",
        },
        { status: 400 },
      );
    }

    const execution = await prisma.workflowExecution.create({
      data: {
        workflowId: workflow.id,
        userId,
        trigger: WorkflowExecutionTrigger.MANUAL,
        status: "PENDING",
        definition: workflow.definition,
        creditsConsumed: 0,
        phases: {
          create: executionPlan.flatMap((phase) =>
            phase.nodes.map((node) => ({
              userId,
              status: "CREATED",
              number: phase.phase,
              node: JSON.stringify(node),
              name: node.data.type,
            })),
          ),
        },
      },
    });

    // Queue execution for controlled background processing
    executionQueue.enqueue(execution.id);

    return NextResponse.json(
      { executionId: execution.id, queued: true },
      { status: 202 },
    );
  } catch (error) {
    console.error("[MOBILE] POST /workflows/[id]/run error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
