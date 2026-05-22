import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { backendEventBus } from "@/lib/backend/event-bus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getExecutionSnapshot(executionId: string, userId: string) {
  const execution = await prisma.workflowExecution.findUnique({
    where: { id: executionId, userId },
    select: {
      id: true,
      status: true,
      creditsConsumed: true,
      startedAt: true,
      completedAt: true,
    },
  });

  if (!execution) {
    return null;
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

  return {
    ...execution,
    phases,
  };
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { executionId: string } },
) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { executionId } = params;
  const authorizedUserId: string = userId;

  const encoder = new TextEncoder();
  let cleanup: (() => void) | undefined;

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const unsubscribers: Array<() => void> = [];

      const close = () => {
        if (closed) {
          return;
        }
        closed = true;
        clearInterval(heartbeatInterval);
        unsubscribers.forEach((unsubscribe) => unsubscribe());
        controller.close();
      };

      cleanup = close;

      const send = (event: string, payload: unknown) => {
        if (closed) {
          return;
        }

        controller.enqueue(
          encoder.encode(
            `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`,
          ),
        );
      };

      const sendSnapshot = async (event = "snapshot") => {
        const snapshot = await getExecutionSnapshot(
          executionId,
          authorizedUserId,
        );
        if (!snapshot) {
          send("error", { error: "not_found" });
          close();
          return;
        }

        send(event, snapshot);
        const done =
          snapshot.status === "COMPLETED" || snapshot.status === "FAILED";
        if (done) {
          setTimeout(close, 200);
        }
      };

      const matchesExecution = (payload: { executionId?: unknown }) =>
        payload.executionId === executionId;

      const subscribe = (event: Parameters<typeof backendEventBus.on>[0]) => {
        const unsubscribe = backendEventBus.on(event, (payload) => {
          if (!matchesExecution(payload)) {
            return;
          }

          send(event, payload);

          if (
            event === "execution-phase-started" ||
            event === "execution-phase-completed" ||
            event === "execution-phase-failed" ||
            event === "execution-started" ||
            event === "execution-completed" ||
            event === "execution-failed"
          ) {
            void sendSnapshot("snapshot");
          }

          if (event === "execution-completed" || event === "execution-failed") {
            setTimeout(close, 200);
          }
        });

        unsubscribers.push(unsubscribe);
      };

      const heartbeatInterval = setInterval(() => {
        send("heartbeat", { timestamp: new Date().toISOString() });
      }, 15000);

      try {
        await sendSnapshot("snapshot");

        subscribe("execution-queued");
        subscribe("execution-started");
        subscribe("execution-phase-started");
        subscribe("execution-phase-completed");
        subscribe("execution-phase-failed");
        subscribe("execution-log");
        subscribe("execution-completed");
        subscribe("execution-failed");
      } catch {
        close();
      }
    },
    cancel() {
      cleanup?.();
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
