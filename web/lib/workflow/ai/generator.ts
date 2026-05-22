import { backendEventBus } from "@/lib/backend/event-bus";
import { GraphOptimizer } from "./agent/graphOptimizer";
import { IntentParser } from "./agent/intentParser";
import { NodeGenerator } from "./agent/nodeGenerator";
import { PatternCache } from "./agent/patternCache";
import { FlowEdge, FlowNode, WorkflowGenerationChunk } from "./agent/types";
import { WorkflowPlanner } from "./agent/workflowPlanner";

function createRequestId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export type GeneratedWorkflow = {
  nodes: FlowNode[];
  edges: FlowEdge[];
  description: string;
  meta?: {
    fromCache: boolean;
    confidence: number;
    requestId: string;
  };
};

type StreamOptions = {
  requestId?: string;
  delayMs?: number;
  onChunk?: (chunk: WorkflowGenerationChunk) => Promise<void> | void;
};

const parser = new IntentParser();
const planner = new WorkflowPlanner();
const nodeGenerator = new NodeGenerator();
const optimizer = new GraphOptimizer();
const patternCache = new PatternCache();

export async function streamWorkflowFromPrompt(
  prompt: string,
  options?: StreamOptions,
): Promise<GeneratedWorkflow> {
  const requestId = options?.requestId ?? createRequestId();
  const startedAt = Date.now();

  backendEventBus.emit("workflow-generation-started", {
    requestId,
    prompt,
    timestamp: new Date().toISOString(),
  });

  const cached = patternCache.get(prompt);
  if (cached) {
    for (let i = 0; i < cached.nodes.length; i += 1) {
      const chunk: WorkflowGenerationChunk = {
        index: i,
        totalHint: cached.nodes.length,
        node: cached.nodes[i],
        edge: cached.edges[i - 1],
      };

      backendEventBus.emit("workflow-generation-node", {
        requestId,
        ...chunk,
        timestamp: new Date().toISOString(),
      });

      if (options?.onChunk) {
        await options.onChunk(chunk);
      }
    }

    const result: GeneratedWorkflow = {
      nodes: cached.nodes,
      edges: cached.edges,
      description: `Workflow generated from cache (${cached.nodes.length} nodes)`,
      meta: {
        fromCache: true,
        confidence: 0.99,
        requestId,
      },
    };

    backendEventBus.emit("workflow-generation-completed", {
      requestId,
      durationMs: Date.now() - startedAt,
      fromCache: true,
      timestamp: new Date().toISOString(),
    });

    return result;
  }

  const intent = parser.parse(prompt);
  const steps = planner.createPlan(intent);

  const iterator = nodeGenerator.stream(
    steps,
    options?.delayMs ?? Number(process.env.AI_STREAM_NODE_DELAY_MS ?? "60"),
  );

  let generatedNodes: FlowNode[] = [];
  let generatedEdges: FlowEdge[] = [];

  while (true) {
    const next = await iterator.next();
    if (next.done) {
      generatedNodes = next.value.nodes;
      generatedEdges = next.value.edges;
      break;
    }

    const chunk = next.value;

    backendEventBus.emit("workflow-generation-node", {
      requestId,
      ...chunk,
      timestamp: new Date().toISOString(),
    });

    if (options?.onChunk) {
      await options.onChunk(chunk);
    }
  }

  const optimized = optimizer.optimize({
    nodes: generatedNodes,
    edges: generatedEdges,
  });

  patternCache.set(prompt, optimized);

  const description = `AI workflow: ${intent.objective.slice(0, 140)}${intent.objective.length > 140 ? "..." : ""}`;

  const result: GeneratedWorkflow = {
    nodes: optimized.nodes,
    edges: optimized.edges,
    description,
    meta: {
      fromCache: false,
      confidence: intent.confidence,
      requestId,
    },
  };

  backendEventBus.emit("workflow-generation-completed", {
    requestId,
    durationMs: Date.now() - startedAt,
    fromCache: false,
    nodesCount: result.nodes.length,
    edgesCount: result.edges.length,
    confidence: intent.confidence,
    timestamp: new Date().toISOString(),
  });

  return result;
}

export async function generateWorkflowFromPrompt(
  userPrompt: string,
): Promise<GeneratedWorkflow> {
  return streamWorkflowFromPrompt(userPrompt, { delayMs: 0 });
}
