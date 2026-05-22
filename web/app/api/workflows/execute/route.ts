import prisma from "@/lib/prisma";
import {
  ExecutionPhaseStatus,
  WorkflowExecutionPlan,
  WorkflowExecutionStatus,
  WorkflowExecutionTrigger,
} from "@/lib/types";
import { TaskRegistry } from "@/lib/workflow/task/Registry";
import { timingSafeEqual } from "crypto";
import parser from "cron-parser";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/backend/api-response";
import { executionQueue } from "@/lib/backend/execution-queue";

const querySchema = z.object({
  workflowId: z.string().min(1),
});

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return jsonError(401, "UNAUTHORIZED", "Unauthorized");
  }

  const secret = authHeader.split(" ")[1];
  if (!validSecret(secret)) {
    return jsonError(401, "UNAUTHORIZED", "Unauthorized");
  }

  const { searchParams } = new URL(request.url);
  const parsedQuery = querySchema.safeParse({
    workflowId: searchParams.get("workflowId") ?? "",
  });

  if (!parsedQuery.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Invalid query parameters",
      parsedQuery.error.flatten(),
    );
  }

  const workflowId = parsedQuery.data.workflowId;

  const workflow = await prisma.workflow.findUnique({
    where: {
      id: workflowId,
    },
  });
  if (!workflow) {
    return jsonError(404, "WORKFLOW_NOT_FOUND", "Workflow not found");
  }

  if (!workflow.executionPlan) {
    return jsonError(
      400,
      "WORKFLOW_NOT_PUBLISHABLE",
      "Workflow execution plan not found",
    );
  }

  const executionPlan = JSON.parse(
    workflow.executionPlan,
  ) as WorkflowExecutionPlan;

  if (!executionPlan) {
    return jsonError(
      400,
      "WORKFLOW_PLAN_INVALID",
      "Workflow execution plan is invalid",
    );
  }

  try {
    const cron = parser.parseExpression(workflow.cron!, { utc: true });
    const nextRun = cron.next().toDate();

    const execution = await prisma.workflowExecution.create({
      data: {
        workflowId,
        userId: workflow.userId,
        definition: workflow.definition,
        status: WorkflowExecutionStatus.PENDING,
        startedAt: new Date(),
        trigger: WorkflowExecutionTrigger.CRON,
        phases: {
          create: executionPlan.flatMap((phase) =>
            phase.nodes.flatMap((node) => {
              return {
                userId: workflow.userId,
                status: ExecutionPhaseStatus.CREATED,
                number: phase.phase,
                node: JSON.stringify(node),
                name: TaskRegistry[node.data.type].label,
              };
            }),
          ),
        },
      },
    });

    executionQueue.enqueue(execution.id, nextRun);

    return jsonOk(
      {
        executionId: execution.id,
        queued: true,
      },
      { status: 202 },
    );
  } catch (error: any) {
    return jsonError(500, "EXECUTION_ENQUEUE_FAILED", "Internal server error", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

function validSecret(secret: string) {
  if (!process.env.API_SECRET) return false;

  try {
    const provided = Buffer.from(secret);
    const expected = Buffer.from(process.env.API_SECRET);
    if (provided.length !== expected.length) {
      return false;
    }

    return timingSafeEqual(provided, expected);
  } catch {
    return false;
  }
}
