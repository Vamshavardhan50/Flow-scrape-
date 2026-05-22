import {
  FlowEdge,
  FlowNode,
  GenerationGraph,
  PlannerStep,
  WorkflowGenerationChunk,
} from "./types";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type GenerationState = {
  nodes: FlowNode[];
  edges: FlowEdge[];
  currentX: number;
  lastPageNodeId?: string;
  lastDataNodeId?: string;
  lastDataHandle?: string;
};

export class NodeGenerator {
  async *stream(
    steps: PlannerStep[],
    delayMs = Number(process.env.AI_STREAM_NODE_DELAY_MS ?? "60"),
  ): AsyncGenerator<WorkflowGenerationChunk, GenerationGraph> {
    const state: GenerationState = {
      nodes: [],
      edges: [],
      currentX: 0,
    };

    const totalHint = steps.length + 2;

    for (const step of steps) {
      const chunks = this.chunksForStep(step, state, totalHint);
      for (const chunk of chunks) {
        state.nodes.push(chunk.node);
        if (chunk.edge) {
          state.edges.push(chunk.edge);
        }
        yield chunk;
        if (delayMs > 0) {
          await sleep(delayMs);
        }
      }
    }

    return {
      nodes: state.nodes,
      edges: state.edges,
    };
  }

  private chunksForStep(
    step: PlannerStep,
    state: GenerationState,
    totalHint: number,
  ): WorkflowGenerationChunk[] {
    const chunks: WorkflowGenerationChunk[] = [];

    const add = (node: FlowNode, edge?: FlowEdge) => {
      chunks.push({
        index: state.nodes.length + chunks.length,
        totalHint,
        node,
        edge,
      });
    };

    const createNode = (
      type: string,
      inputs: Record<string, string>,
      y = 0,
    ): FlowNode => {
      const node: FlowNode = {
        id: `node-${state.nodes.length + chunks.length + 1}`,
        type: "FlowScrapeNode",
        dragHandle: ".drag-handle",
        position: { x: state.currentX, y },
        data: {
          type: type as any,
          inputs,
        },
      };
      state.currentX += 340;
      return node;
    };

    const connect = (
      source: string,
      target: string,
      sourceHandle: string,
      targetHandle: string,
    ): FlowEdge => ({
      id: `edge-${state.edges.length + chunks.length + 1}`,
      source,
      target,
      sourceHandle,
      targetHandle,
    });

    if (step.type === "launch") {
      const node = createNode("LAUNCH_BROWSER", {
        "Website Url": String(step.payload.url ?? "https://example.com"),
      });
      state.lastPageNodeId = node.id;
      add(node);
      return chunks;
    }

    if (step.type === "navigate") {
      const node = createNode("NAVIGATE_URL", {
        Url: String(step.payload.url ?? "https://example.com"),
      });
      const edge = state.lastPageNodeId
        ? connect(state.lastPageNodeId, node.id, "Web page", "Web page")
        : undefined;
      state.lastPageNodeId = node.id;
      add(node, edge);
      return chunks;
    }

    if (step.type === "wait") {
      const node = createNode("WAIT_FOR_ELEMENT", {
        Selector: String(step.payload.selector ?? "body"),
        Visiblity: String(step.payload.visibility ?? "visible"),
      });
      const edge = state.lastPageNodeId
        ? connect(state.lastPageNodeId, node.id, "Web page", "Web page")
        : undefined;
      state.lastPageNodeId = node.id;
      add(node, edge);
      return chunks;
    }

    if (step.type === "click") {
      const node = createNode("CLICK_ELEMENT", {
        Selector: String(step.payload.selector ?? "button"),
      });
      const edge = state.lastPageNodeId
        ? connect(state.lastPageNodeId, node.id, "Web page", "Web page")
        : undefined;
      state.lastPageNodeId = node.id;
      add(node, edge);
      return chunks;
    }

    if (step.type === "extract") {
      const htmlNode = createNode("PAGE_TO_HTML", {});
      const htmlEdge = state.lastPageNodeId
        ? connect(state.lastPageNodeId, htmlNode.id, "Web page", "Web page")
        : undefined;
      add(htmlNode, htmlEdge);

      const extractNode = createNode("EXTRACT_TEXT_FROM_ELEMENT", {
        Selector: String(step.payload.selector ?? "body"),
      });
      const extractEdge = connect(htmlNode.id, extractNode.id, "HTML", "Html");
      add(extractNode, extractEdge);

      state.lastPageNodeId = htmlNode.id;
      state.lastDataNodeId = extractNode.id;
      state.lastDataHandle = "Extracted Text";
      return chunks;
    }

    if (step.type === "loop") {
      const loopNode = createNode("READ_PROPERTY_FROM_JSON", {
        "Property name": String(step.payload.property ?? "items"),
      });

      const loopEdge =
        state.lastDataNodeId && state.lastDataHandle
          ? connect(
              state.lastDataNodeId,
              loopNode.id,
              state.lastDataHandle,
              "JSON",
            )
          : undefined;

      add(loopNode, loopEdge);
      state.lastDataNodeId = loopNode.id;
      state.lastDataHandle = "Property Value";
      return chunks;
    }

    if (step.type === "ai") {
      const aiNode = createNode("EXTRACT_DATA_WITH_AI", {
        Prompt: String(step.payload.prompt ?? "Extract structured data"),
        Credentials: String(step.payload.credentials ?? ""),
      });
      const aiEdge =
        state.lastDataNodeId && state.lastDataHandle
          ? connect(
              state.lastDataNodeId,
              aiNode.id,
              state.lastDataHandle,
              "Content",
            )
          : undefined;

      add(aiNode, aiEdge);
      state.lastDataNodeId = aiNode.id;
      state.lastDataHandle = "Extracted Data";
      return chunks;
    }

    const exportNode = createNode("EXPORT_TO_CSV", {});
    const exportEdge =
      state.lastDataNodeId && state.lastDataHandle
        ? connect(
            state.lastDataNodeId,
            exportNode.id,
            state.lastDataHandle,
            "Data",
          )
        : undefined;
    add(exportNode, exportEdge);
    state.lastDataNodeId = exportNode.id;
    state.lastDataHandle = "CSV";

    return chunks;
  }
}
