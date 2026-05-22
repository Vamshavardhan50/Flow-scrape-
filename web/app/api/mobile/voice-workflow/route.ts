import { auth } from "@clerk/nextjs/server";
import { NextRequest } from "next/server";
import {
  generateWorkflowFromPrompt,
  streamWorkflowFromPrompt,
} from "@/lib/workflow/ai/generator";
import prisma from "@/lib/prisma";
import { WorkflowStatus } from "@/lib/types";
import { z } from "zod";
import { jsonError, jsonOk } from "@/lib/backend/api-response";
import { checkRateLimit } from "@/lib/backend/rate-limit";
import { startRequestDedupe } from "@/lib/backend/request-dedupe";

const voiceWorkflowSchema = z.object({
  transcript: z.string().min(3).max(8000),
  name: z.string().min(2).max(120).optional(),
  persist: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return jsonError(401, "UNAUTHORIZED", "Unauthorized");
  }

  let dedupeRelease: (() => void) | undefined;

  try {
    const rateLimit = checkRateLimit(`voice-workflow:${userId}`, {
      max: 15,
      windowMs: 60_000,
    });

    if (!rateLimit.allowed) {
      return jsonError(429, "RATE_LIMITED", "Too many voice workflow requests");
    }

    const body = voiceWorkflowSchema.parse(await req.json());
    const transcript = body.transcript.trim();
    const workflowName = body.name?.trim() || "Voice Workflow";
    const persist = body.persist ?? true;

    const dedupe = startRequestDedupe(
      `voice-workflow:${userId}:${transcript.toLowerCase()}:${workflowName.toLowerCase()}`,
      15_000,
    );
    dedupeRelease = dedupe.release;

    if (dedupe.duplicated) {
      return jsonError(
        409,
        "DUPLICATE_REQUEST",
        "A similar request is already processing",
      );
    }

    const accept = req.headers.get("accept") ?? "";
    const stream =
      req.nextUrl.searchParams.get("stream") === "1" ||
      accept.includes("text/event-stream");

    if (stream) {
      const encoder = new TextEncoder();

      const sse = new ReadableStream({
        async start(controller) {
          const write = (event: string, data: Record<string, unknown>) => {
            controller.enqueue(encoder.encode(`event: ${event}\n`));
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(data)}\n\n`),
            );
          };

          try {
            write("start", {
              workflowName,
            });

            const generated = await streamWorkflowFromPrompt(transcript, {
              onChunk: async (chunk) => {
                write("node", {
                  index: chunk.index,
                  totalHint: chunk.totalHint,
                  node: chunk.node,
                  edge: chunk.edge,
                });
              },
            });

            let workflowId: string | undefined;
            if (persist) {
              const workflow = await prisma.workflow.create({
                data: {
                  userId,
                  name: workflowName,
                  description: generated.description,
                  definition: JSON.stringify({
                    nodes: generated.nodes,
                    edges: generated.edges,
                  }),
                  status: WorkflowStatus.DRAFT,
                },
              });
              workflowId = workflow.id;
            }

            write("completed", {
              workflowId,
              description: generated.description,
              meta: generated.meta,
            });
          } catch (error) {
            write("error", {
              message:
                error instanceof Error
                  ? error.message
                  : "Failed to generate workflow",
            });
          } finally {
            dedupe.release();
            controller.close();
          }
        },
      });

      return new Response(sse, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      });
    }

    const generated = await generateWorkflowFromPrompt(transcript);

    const workflow = persist
      ? await prisma.workflow.create({
          data: {
            userId,
            name: workflowName,
            description: generated.description,
            definition: JSON.stringify({
              nodes: generated.nodes,
              edges: generated.edges,
            }),
            status: WorkflowStatus.DRAFT,
          },
        })
      : null;

    dedupe.release();

    return jsonOk({
      workflowId: workflow?.id,
      description: generated.description,
      meta: generated.meta,
    });
  } catch (e: unknown) {
    dedupeRelease?.();

    if (e instanceof z.ZodError) {
      return jsonError(
        400,
        "VALIDATION_ERROR",
        "Invalid request payload",
        e.flatten(),
      );
    }

    const message =
      e instanceof Error ? e.message : "Failed to generate workflow";
    return jsonError(500, "GENERATION_FAILED", message);
  }
}
