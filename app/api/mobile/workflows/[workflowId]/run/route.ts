import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { executeWorkflow } from "@/lib/workflow/executeWorkflow";
import { WorkflowExecutionTrigger, WorkflowStatus } from "@/lib/types";
import { flowToExecutionPlan } from "@/lib/workflow/executionPlan";
import { TaskRegistry } from "@/lib/workflow/task/Registry";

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

    // Calculate credit cost using TaskRegistry for accurate per-task credits
    const creditsCost = executionPlan.reduce(
      (acc, phase) =>
        acc +
        phase.nodes.reduce(
          (s, n) => s + (TaskRegistry[n.data.type]?.credits ?? 1),
          0,
        ),
      0,
    );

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

    // Fire-and-forget execution
    executeWorkflow(execution.id).catch((err) =>
      console.error("[MOBILE] executeWorkflow error:", err),
    );

    return NextResponse.json({ executionId: execution.id }, { status: 201 });
  } catch (error) {
    console.error("[MOBILE] POST /workflows/[id]/run error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
