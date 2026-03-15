import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: { workflowId: string } },
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") ?? "20");
    const offset = parseInt(searchParams.get("offset") ?? "0");

    // Verify ownership
    const workflow = await prisma.workflow.findUnique({
      where: { id: params.workflowId, userId },
      select: { id: true },
    });

    if (!workflow) {
      return NextResponse.json(
        { error: "Workflow not found" },
        { status: 404 },
      );
    }

    const executions = await prisma.workflowExecution.findMany({
      where: { workflowId: params.workflowId, userId },
      orderBy: { createdAt: "desc" },
      take: Math.min(limit, 100),
      skip: offset,
      select: {
        id: true,
        status: true,
        trigger: true,
        creditsConsumed: true,
        createdAt: true,
        startedAt: true,
        completedAt: true,
        phases: {
          select: { id: true, status: true, number: true, name: true },
          orderBy: { number: "asc" },
        },
      },
    });

    const total = await prisma.workflowExecution.count({
      where: { workflowId: params.workflowId, userId },
    });

    return NextResponse.json({ executions, total });
  } catch (error) {
    console.error("[MOBILE] GET /workflows/[id]/executions error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
