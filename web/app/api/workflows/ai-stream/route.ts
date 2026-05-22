import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { streamWorkflowFromPrompt } from "@/lib/workflow/ai/generator";
import { jsonError } from "@/lib/backend/api-response";
import { checkRateLimit } from "@/lib/backend/rate-limit";
import { startRequestDedupe } from "@/lib/backend/request-dedupe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const requestSchema = z.object({
  workflowId: z.string().min(1),
  prompt: z.string().min(3).max(8000),
  persist: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return jsonError(401, "UNAUTHORIZED", "Unauthorized");
  }

  let payload: z.infer<typeof requestSchema>;
  try {
    payload = requestSchema.parse(await req.json());
  } catch (error) {
    if (error instanceof z.ZodError) {
      return jsonError(
        400,
        "VALIDATION_ERROR",
        "Invalid request payload",
        error.flatten(),
      );
    }
    return jsonError(400, "VALIDATION_ERROR", "Invalid request payload");
  }

  const prompt = payload.prompt.trim();
  if (!prompt) {
    return jsonError(400, "VALIDATION_ERROR", "Prompt is required");
  }

  const rateLimit = checkRateLimit(`ai-stream:${userId}`, {
    max: 10,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return jsonError(429, "RATE_LIMITED", "Too many AI requests");
  }

  const workflow = await prisma.workflow.findUnique({
    where: { id: payload.workflowId, userId },
  });

  if (!workflow) {
    return jsonError(404, "WORKFLOW_NOT_FOUND", "Workflow not found");
  }

  const persist = payload.persist ?? true;
  const dedupe = startRequestDedupe(
    `ai-stream:${userId}:${payload.workflowId}:${prompt.toLowerCase()}`,
    20_000,
  );

  if (dedupe.duplicated) {
    return jsonError(
      409,
      "DUPLICATE_REQUEST",
      "A similar request is already processing",
    );
  }

  const encoder = new TextEncoder();
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    async start(controller) {
      const write = (event: string, data: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`event: ${event}\n`));
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      const close = () => {
        if (heartbeat) {
          clearInterval(heartbeat);
        }
        dedupe.release();
        controller.close();
      };

      heartbeat = setInterval(() => {
        write("heartbeat", { timestamp: new Date().toISOString() });
      }, 15000);

      try {
        write("start", {
          workflowId: workflow.id,
          timestamp: new Date().toISOString(),
        });

        const generated = await streamWorkflowFromPrompt(prompt, {
          onChunk: (chunk) => {
            write("node", {
              index: chunk.index,
              totalHint: chunk.totalHint,
              node: chunk.node,
              edge: chunk.edge,
            });
          },
        });

        if (persist) {
          await prisma.workflow.update({
            where: { id: workflow.id, userId },
            data: {
              description: generated.description,
              definition: JSON.stringify({
                nodes: generated.nodes,
                edges: generated.edges,
              }),
            },
          });
        }

        write("completed", {
          workflowId: workflow.id,
          description: generated.description,
          meta: generated.meta,
          nodes: generated.nodes,
          edges: generated.edges,
        });
      } catch (error) {
        write("error", {
          message:
            error instanceof Error
              ? error.message
              : "Failed to generate workflow",
        });
      } finally {
        close();
      }
    },
    cancel() {
      if (heartbeat) {
        clearInterval(heartbeat);
      }
      dedupe.release();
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
