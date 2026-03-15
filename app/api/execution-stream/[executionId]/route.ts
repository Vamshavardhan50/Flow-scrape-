import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { executionId: string } }
) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { executionId } = params;
  // Capture userId in a const so TypeScript knows it's non-null inside the closure
  const authorizedUserId: string = userId;

  const encoder = new TextEncoder();
  let intervalId: ReturnType<typeof setInterval>;

  const stream = new ReadableStream({
    start(controller) {
      async function pushUpdate() {
        try {
          // Query execution and phases separately to avoid Prisma include typing issues
          const execution = await prisma.workflowExecution.findUnique({
            where: { id: executionId, userId: authorizedUserId },
          });

          if (!execution) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ error: "not_found" })}\n\n`)
            );
            clearInterval(intervalId);
            controller.close();
            return;
          }

          const phases = await prisma.executionPhase.findMany({
            where: { workflowExecutionId: executionId },
            orderBy: { number: "asc" },
            select: {
              id: true,
              number: true,
              name: true,
              status: true,
              startedAt: true,
              completedAt: true,
              creditsConsumed: true,
            },
          });

          const payload = {
            id: execution.id,
            status: execution.status,
            creditsConsumed: execution.creditsConsumed,
            startedAt: execution.startedAt,
            completedAt: execution.completedAt,
            phases,
          };

          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
          );

          const done =
            execution.status === "COMPLETED" || execution.status === "FAILED";
          if (done) {
            clearInterval(intervalId);
            setTimeout(() => controller.close(), 200);
          }
        } catch {
          clearInterval(intervalId);
          controller.close();
        }
      }

      pushUpdate();
      intervalId = setInterval(pushUpdate, 1000);
    },
    cancel() {
      clearInterval(intervalId);
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
