"use server";

import prisma from "@/lib/prisma";
import { WorkflowStatus } from "@/lib/types";
import {
  buildChatAgentCacheKey,
  getCachedChatAgentResolution,
  runWorkflowFastPathAgent,
  setCachedChatAgentResolution,
} from "@/lib/workflow/ai/chatAgent";
import type { WorkflowDefinition } from "@/lib/workflow/ai/chatAgent";
import { auth } from "@clerk/nextjs/server";
import OpenAI from "openai";
import { redirect } from "next/navigation";

const SYSTEM_PROMPT = `You are a web scraping workflow builder. Given a user's description, generate a valid workflow as JSON.

Available task types and their exact input/output names:
- LAUNCH_BROWSER: inputs=["Website Url"], outputs=["Web page"] (always first node)
- PAGE_TO_HTML: inputs=["Web page"], outputs=["HTML","Web page"]
- EXTRACT_TEXT_FROM_ELEMENT: inputs=["Html","Selector"], outputs=["Extracted Text"]
- EXTRACT_DATA_WITH_AI: inputs=["Content","Credentials","Prompt"], outputs=["Extracted Data"]
- FILL_INPUT: inputs=["Web page","Selector","Value"], outputs=[]
- CLICK_ELEMENT: inputs=["Web page","Selector"], outputs=[]
- WAIT_FOR_ELEMENT: inputs=["Web page","Selector","Visiblity"], outputs=["Web page"]
- NAVIGATE_URL: inputs=["Web page","Url"], outputs=["Web page"]
- SCROLL_TO_ELEMENT: inputs=["Web page","Selector"], outputs=[]
- READ_PROPERTY_FROM_JSON: inputs=["JSON","Property Name"], outputs=["Property Value"]
- ADD_PROPERTY_TO_JSON: inputs=["JSON","Property Name","Property Value"], outputs=["Updated JSON"]
- DELIVER_VIA_WEBHOOK: inputs=["Body","Target url"], outputs=[]

Rules:
- Always start with LAUNCH_BROWSER
- Connect outputs to inputs via edges (sourceHandle = output name, targetHandle = input name)
- Layout nodes left to right, 300px horizontal spacing, 150px vertical for parallel nodes
- Static inputs (not connected) go in node data.inputs as key-value strings
- Return ONLY valid JSON, no markdown, no explanation

Output format:
{
  "nodes": [
    {
      "id": "node-1",
      "type": "FlowScrapeNode",
      "dragHandle": ".drag-handle",
      "position": {"x": 0, "y": 0},
      "data": {"type": "LAUNCH_BROWSER", "inputs": {"Website Url": "https://example.com"}}
    }
  ],
  "edges": [
    {
      "id": "edge-1",
      "source": "node-1",
      "target": "node-2",
      "sourceHandle": "Web page",
      "targetHandle": "Web page"
    }
  ]
}`;

export async function generateWorkflowFromText({
  prompt,
  name,
  description,
}: {
  prompt: string;
  name: string;
  description?: string;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Build a scraping workflow for: ${prompt}\n\nWorkflow name: ${name}`,
      },
    ],
    temperature: 0.2,
    response_format: { type: "json_object" },
  });

  const raw = completion.choices[0].message.content;
  if (!raw) throw new Error("AI returned empty response");

  let definition: { nodes: unknown[]; edges: unknown[] };
  try {
    definition = JSON.parse(raw);
  } catch {
    throw new Error("AI returned invalid JSON");
  }

  if (!Array.isArray(definition.nodes) || definition.nodes.length === 0) {
    throw new Error("AI did not generate any nodes");
  }

  const workflow = await prisma.workflow.create({
    data: {
      userId,
      name,
      description: description ?? prompt.slice(0, 200),
      definition: JSON.stringify(definition),
      status: WorkflowStatus.DRAFT,
    },
  });

  if (!workflow) throw new Error("Failed to save workflow");

  redirect(`/workflow/editor/${workflow.id}`);
}

export async function generateWorkflowFromVoice({
  transcript,
  name,
}: {
  transcript: string;
  name: string;
}) {
  return generateWorkflowFromText({ prompt: transcript, name });
}

export async function chatWithWorkflow({
  workflowId,
  message,
  currentDefinition,
}: {
  workflowId: string;
  message: string;
  currentDefinition: string;
}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  const startedAt = Date.now();

  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId, userId },
  });
  if (!workflow) throw new Error("Workflow not found");

  await prisma.chatMessage.create({
    data: { userId, workflowId, role: "user", content: message },
  });

  const cacheKey = buildChatAgentCacheKey(
    workflowId,
    message,
    currentDefinition,
  );
  const cached = getCachedChatAgentResolution(cacheKey);

  if (cached) {
    await prisma.chatMessage.create({
      data: {
        userId,
        workflowId,
        role: "assistant",
        content: cached.response,
      },
    });

    return {
      response: cached.response,
      workflow: cached.workflow,
      meta: {
        source: "agent-cache" as const,
        confidence: cached.confidence,
        latencyMs: Date.now() - startedAt,
      },
    };
  }

  const fastPathResolution = runWorkflowFastPathAgent(
    message,
    currentDefinition,
  );

  if (fastPathResolution) {
    setCachedChatAgentResolution(cacheKey, fastPathResolution);

    await prisma.chatMessage.create({
      data: {
        userId,
        workflowId,
        role: "assistant",
        content: fastPathResolution.response,
      },
    });

    return {
      response: fastPathResolution.response,
      workflow: fastPathResolution.workflow,
      meta: {
        source: "agent-fast-path" as const,
        confidence: fastPathResolution.confidence,
        latencyMs: Date.now() - startedAt,
      },
    };
  }

  const openaiApiKey = process.env.OPENAI_API_KEY;
  if (!openaiApiKey) {
    const fallbackResponse =
      "I can answer with instant rule-based edits right now, but advanced AI changes need OPENAI_API_KEY configured.";

    await prisma.chatMessage.create({
      data: {
        userId,
        workflowId,
        role: "assistant",
        content: fallbackResponse,
      },
    });

    return {
      response: fallbackResponse,
      workflow: null,
      meta: {
        source: "agent-fast-path" as const,
        confidence: 0.7,
        latencyMs: Date.now() - startedAt,
      },
    };
  }

  const openai = new OpenAI({ apiKey: openaiApiKey });

  const chatPrompt = `You are a workflow modification assistant. The user has an existing workflow definition and wants to modify it.

Current workflow JSON:
${currentDefinition}

The user says: "${message}"

If they want to add/modify/remove nodes, return the FULL updated workflow JSON in the same format.
If they just have a question, return a JSON object like: {"response": "your answer here", "workflow": null}
If they want changes, return: {"response": "description of changes", "workflow": {nodes: [...], edges: [...]}}

${SYSTEM_PROMPT}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: chatPrompt }],
    temperature: 0.2,
    response_format: { type: "json_object" },
  });

  const raw = completion.choices[0].message.content ?? "{}";

  let parsed: {
    response?: unknown;
    workflow?: unknown;
  } = {};

  try {
    parsed = JSON.parse(raw) as {
      response?: unknown;
      workflow?: unknown;
    };
  } catch {
    parsed = {
      response: "I could not parse the AI response. Please try again.",
    };
  }

  const workflowCandidate: WorkflowDefinition | null =
    parsed.workflow &&
    typeof parsed.workflow === "object" &&
    Array.isArray((parsed.workflow as { nodes?: unknown[] }).nodes) &&
    Array.isArray((parsed.workflow as { edges?: unknown[] }).edges)
      ? (parsed.workflow as WorkflowDefinition)
      : null;

  const assistantResponse =
    typeof parsed.response === "string" && parsed.response.trim().length > 0
      ? parsed.response.trim()
      : workflowCandidate
        ? "Updated the workflow based on your request."
        : "I understood your request, but could not apply a workflow change.";

  const result = {
    response: assistantResponse,
    workflow: workflowCandidate,
    confidence: workflowCandidate ? 0.85 : 0.78,
  };

  setCachedChatAgentResolution(cacheKey, result);

  await prisma.chatMessage.create({
    data: {
      userId,
      workflowId,
      role: "assistant",
      content: result.response,
    },
  });

  return {
    response: result.response,
    workflow: result.workflow,
    meta: {
      source: "agent-llm" as const,
      confidence: result.confidence,
      latencyMs: Date.now() - startedAt,
    },
  };
}

export async function getChatHistory(workflowId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthenticated");

  return prisma.chatMessage.findMany({
    where: { userId, workflowId },
    orderBy: { createdAt: "asc" },
    take: 50,
  });
}
