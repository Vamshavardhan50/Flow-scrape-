import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: { executionId: string } },
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const execution = await prisma.workflowExecution.findUnique({
      where: { id: params.executionId, userId },
      include: {
        phases: {
          orderBy: { number: "asc" },
          include: {
            logs: {
              orderBy: { timestamp: "asc" },
            },
          },
        },
      },
    });

    if (!execution) {
      return NextResponse.json(
        { error: "Execution not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ execution });
  } catch (error) {
    console.error("[MOBILE] GET /executions/[id] error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
