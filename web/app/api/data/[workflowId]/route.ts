import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createHash } from "crypto";

// Public endpoint: GET /api/data/[workflowId]?key=<api_key>
// Returns the JSON output from the latest completed execution of the workflow
export async function GET(
  req: NextRequest,
  { params }: { params: { workflowId: string } },
) {
  const { workflowId } = params;
  const apiKey = req.nextUrl.searchParams.get("key");

  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing API key. Provide ?key=<your_key>" },
      { status: 401 },
    );
  }

  // Validate API key: sha256(workflowId + API_SECRET)
  const expectedKey = createHash("sha256")
    .update(workflowId + (process.env.API_SECRET ?? ""))
    .digest("hex")
    .slice(0, 32);

  if (apiKey !== expectedKey) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
  });

  if (!workflow) {
    return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
  }

  // Get the latest completed execution
  const execution = await prisma.workflowExecution.findFirst({
    where: { workflowId, status: "COMPLETED" },
    orderBy: { completedAt: "desc" },
    include: {
      phases: {
        where: { status: "COMPLETED" },
        orderBy: { number: "asc" },
        select: { name: true, outputs: true, completedAt: true },
      },
    },
  });

  if (!execution) {
    return NextResponse.json(
      { error: "No completed executions found" },
      { status: 404 },
    );
  }

  // Aggregate all outputs from all phases into a single response
  const outputs: Record<string, unknown> = {};
  for (const phase of execution.phases) {
    if (!phase.outputs) continue;
    try {
      const phaseOutputs = JSON.parse(phase.outputs) as Record<string, string>;
      for (const [key, value] of Object.entries(phaseOutputs)) {
        // Try to parse JSON values for nested structure
        try {
          outputs[`${phase.name}.${key}`] = JSON.parse(value);
        } catch {
          outputs[`${phase.name}.${key}`] = value;
        }
      }
    } catch {
      // Skip unparseable phase outputs
    }
  }

  return NextResponse.json(
    {
      workflowId,
      workflowName: workflow.name,
      executionId: execution.id,
      completedAt: execution.completedAt,
      creditsConsumed: execution.creditsConsumed,
      data: outputs,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=60",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}
