"use client";
import { Workflow } from "@prisma/client";
import {
  addEdge,
  Background,
  BackgroundVariant,
  Connection,
  Controls,
  Edge,
  getOutgoers,
  ReactFlow,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from "@xyflow/react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import "@xyflow/react/dist/style.css";
import { AppNode, TaskType } from "@/lib/types";
import { createFlowNode } from "@/lib/workflow/CreateFlowNode";
import NodeComponent from "./nodes/NodeComponent";
import DeletableEdge from "./edges/DeletableEdge";
import { TaskRegistry } from "@/lib/workflow/task/Registry";
import WorkflowChatPanel from "./WorkflowChatPanel";
import { updateWorkFlow } from "@/actions/workflows";
import { applyAiGeneration } from "@/actions/aiWorkflow";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { AiBuilderOverlay, type AiBuilderPhase } from "./AiBuilderOverlay";

const nodeTypes = {
  FlowScrapeNode: NodeComponent,
};
const edgeTypes = {
  default: DeletableEdge,
};

const snapGrid: [number, number] = [50, 50];
const fitViewOptions = { padding: 1 };
const AUTO_SAVE_DELAY = 1500;
const NODE_STAGGER_MS = 160;
const EDGE_STAGGER_MS = 90;
const NODE_X_GAP = 520;
const NODE_Y_GAP = 240;

function FlowEditor({
  workflow,
  aiPrompt,
}: {
  workflow: Workflow;
  aiPrompt?: string | null;
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState<AppNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const { screenToFlowPosition, updateNodeData, fitView, toObject } =
    useReactFlow();
  const router = useRouter();

  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialLoad = useRef(true);
  const aiGenStarted = useRef(false);

  const [aiPhase, setAiPhase] = useState<AiBuilderPhase | null>(null);
  const [aiPlacedCount, setAiPlacedCount] = useState(0);
  const [aiTotalCount, setAiTotalCount] = useState(0);

  // ─── Load workflow definition on mount ───────────────────────────
  useEffect(() => {
    console.log(
      "%c[FlowEditor] mount — workflow.id:",
      "color:#3b82f6;font-weight:bold",
      workflow.id,
      "| aiPrompt:",
      aiPrompt ?? "none",
    );
    try {
      const flow = JSON.parse(workflow.definition);
      if (!flow) return;
      console.log(
        "[FlowEditor] loaded definition — nodes:",
        flow.nodes?.length ?? 0,
        "edges:",
        flow.edges?.length ?? 0,
      );
      setNodes(flow.nodes || []);
      setEdges(flow.edges || []);
      setTimeout(() => fitView(fitViewOptions), 50);
    } catch (err) {
      console.error("[FlowEditor] failed to parse workflow.definition:", err);
    }
  }, [workflow.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── AI generation trigger (once per mount) ───────────────────────
  useEffect(() => {
    console.log(
      "%c[FlowEditor] aiPrompt effect — aiPrompt:",
      "color:#a855f7",
      aiPrompt,
      "| already started:",
      aiGenStarted.current,
    );
    if (!aiPrompt || aiGenStarted.current) return;
    aiGenStarted.current = true;
    console.log(
      "%c[FlowEditor] 5. Starting AI generation for workflow:",
      "color:#a855f7;font-weight:bold",
      workflow.id,
    );
    runAiGeneration(aiPrompt);
  }, [aiPrompt]); // eslint-disable-line react-hooks/exhaustive-deps

  async function placeGeneratedWorkflow(newNodes: AppNode[], newEdges: Edge[]) {
    const layoutedNodes = layoutAiNodes(newNodes, newEdges);

    setNodes([]);
    setEdges([]);

    // Phase 2 — stagger nodes onto canvas
    setAiPhase("placing");
    setAiTotalCount(layoutedNodes.length);
    setAiPlacedCount(0);
    console.log(
      "%c[FlowEditor] 9. Stagger-placing",
      "color:#3b82f6;font-weight:bold",
      layoutedNodes.length,
      "nodes...",
    );

    for (let i = 0; i < layoutedNodes.length; i++) {
      await delay(NODE_STAGGER_MS);
      const node: AppNode = {
        ...layoutedNodes[i],
        data: { ...layoutedNodes[i].data, isNew: true },
      };
      setNodes((prev) => [...prev, node]);
      setAiPlacedCount(i + 1);
    }

    // Clear entrance-animation flags
    await delay(320);
    setNodes((prev) =>
      prev.map((node) => ({
        ...node,
        data: { ...node.data, isNew: false },
      })),
    );

    // Add edges (staggered reveal)
    await delay(120);
    for (let i = 0; i < newEdges.length; i++) {
      await delay(EDGE_STAGGER_MS);
      const edge = { ...newEdges[i], animated: true } as Edge;
      setEdges((prev) => [...prev, edge]);
    }

    // Fit everything into view
    await delay(120);
    fitView({ ...fitViewOptions, duration: 700 });

    setAiPhase(null);
    console.log(
      "%c[FlowEditor] 10. AI generation complete! Cleaning URL.",
      "color:#22c55e;font-weight:bold",
    );
    router.replace(`/workflow/editor/${workflow.id}`);
    toast.success("Workflow built! Start editing.", { duration: 3000 });
  }

  async function runAiGenerationStream(prompt: string) {
    const response = await fetch("/api/workflows/ai-stream", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({ workflowId: workflow.id, prompt }),
    });

    if (!response.ok || !response.body) {
      return false;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let pendingNodes: AppNode[] | null = null;
    let pendingEdges: Edge[] | null = null;
    let streamError: string | null = null;

    const handleEvent = async (event: string, payload: any) => {
      if (event === "error") {
        streamError = payload?.message ?? "AI generation failed";
        return;
      }

      if (event === "completed") {
        pendingNodes = (payload?.nodes ?? []) as AppNode[];
        pendingEdges = (payload?.edges ?? []) as Edge[];
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split("\n\n");
      buffer = frames.pop() ?? "";

      for (const frame of frames) {
        const lines = frame.split("\n");
        let event = "message";
        let data = "";

        for (const line of lines) {
          if (line.startsWith("event:")) {
            event = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            data += line.slice(5).trim();
          }
        }

        if (!data) continue;

        let payload: any = null;
        try {
          payload = JSON.parse(data);
        } catch {
          payload = { message: data };
        }

        await handleEvent(event, payload);
      }
    }

    if (streamError) {
      throw new Error(streamError);
    }

    if (pendingNodes && pendingEdges) {
      await placeGeneratedWorkflow(pendingNodes, pendingEdges);
      return true;
    }

    return false;
  }

  async function runAiGeneration(prompt: string) {
    try {
      console.log(
        "%c[FlowEditor] 6. runAiGeneration — phase: thinking",
        "color:#a855f7;font-weight:bold",
      );
      setAiPlacedCount(0);
      setAiTotalCount(0);
      setAiPhase("thinking");

      console.log(
        "%c[FlowEditor] 7. Trying AI streaming endpoint...",
        "color:#a855f7;font-weight:bold",
      );
      const streamed = await runAiGenerationStream(prompt);
      if (streamed) {
        return;
      }

      console.log(
        "%c[FlowEditor] 8. Streaming unavailable, falling back to applyAiGeneration...",
        "color:#a855f7;font-weight:bold",
      );
      const result = await applyAiGeneration(workflow.id, prompt);
      console.log(
        "%c[FlowEditor] 9. applyAiGeneration returned:",
        "color:#22c55e;font-weight:bold",
        { nodes: result.nodes.length, edges: result.edges.length },
      );

      await placeGeneratedWorkflow(result.nodes, result.edges);
    } catch (err) {
      console.error(
        "%c[FlowEditor] ERROR in runAiGeneration:",
        "color:#ef4444;font-weight:bold",
        err,
      );
      setAiPhase(null);
      toast.error(err instanceof Error ? err.message : "AI generation failed", {
        duration: 6000,
      });
      router.replace(`/workflow/editor/${workflow.id}`);
    }
  }

  // ─── Debounced auto-save ──────────────────────────────────────────
  useEffect(() => {
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }
    // Don't auto-save while AI is still placing nodes
    if (aiPhase) return;

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(async () => {
      try {
        const definition = JSON.stringify(toObject());
        await updateWorkFlow({ id: workflow.id, definition });
        toast.success("Auto-saved", { id: "auto-save", duration: 1500 });
      } catch {
        // Silent — user can manually save
      }
    }, AUTO_SAVE_DELAY);

    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [nodes, edges]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Drag-and-drop ───────────────────────────────────────────────
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const taskType = event.dataTransfer.getData("application/reactflow");
      if (!taskType) return;
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      const newNode = createFlowNode(taskType as TaskType, position);
      setNodes((nds) => nds.concat(newNode));
    },
    [setNodes, screenToFlowPosition],
  );

  // ─── Edge connection ─────────────────────────────────────────────
  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => addEdge({ ...connection, animated: true }, eds));
      if (!connection.targetHandle) return;
      const node = nodes.find((n) => n.id === connection.target);
      if (!node) return;
      updateNodeData(node.id, {
        inputs: { ...node.data.inputs, [connection.targetHandle]: "" },
      });
    },
    [setEdges, updateNodeData, nodes],
  );

  const isValidConnection = useCallback(
    (connection: Edge | Connection) => {
      if (connection.source === connection.target) return false;

      const sourceNode = nodes.find((n) => n.id === connection.source);
      const targetNode = nodes.find((n) => n.id === connection.target);
      if (!sourceNode || !targetNode) return false;

      const sourceTask = TaskRegistry[sourceNode.data.type];
      const targetTask = TaskRegistry[targetNode.data.type];

      const output = sourceTask.outputs.find(
        (o) => o.name === connection.sourceHandle,
      );
      const input = targetTask.inputs.find(
        (i) => i.name === connection.targetHandle,
      );

      if (input?.type !== output?.type) return false;

      const hasCycle = (node: AppNode, visited = new Set<string>()) => {
        if (visited.has(node.id)) return false;
        visited.add(node.id);
        for (const outgoer of getOutgoers(node, nodes, edges)) {
          if (outgoer.id === connection.source) return true;
          if (hasCycle(outgoer, visited)) return true;
        }
        return false;
      };

      return !hasCycle(targetNode);
    },
    [nodes, edges],
  );

  return (
    <main className="h-full w-full relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onEdgesChange={onEdgesChange}
        onNodesChange={onNodesChange}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        snapToGrid
        snapGrid={snapGrid}
        fitView
        fitViewOptions={fitViewOptions}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
      >
        <Controls position="top-left" fitViewOptions={fitViewOptions} />
        <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
      </ReactFlow>

      {/* Live AI building overlay */}
      {aiPhase && (
        <AiBuilderOverlay
          phase={aiPhase}
          placedCount={aiPlacedCount}
          totalCount={aiTotalCount}
        />
      )}

      <WorkflowChatPanel
        workflowId={workflow.id}
        currentDefinition={JSON.stringify({ nodes, edges })}
        onWorkflowUpdate={(updated) => {
          setNodes(updated.nodes as AppNode[]);
          setEdges(updated.edges as Edge[]);
          setTimeout(() => fitView(fitViewOptions), 50);
        }}
      />
    </main>
  );
}

/** Simple promise-based delay helper */
function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function layoutAiNodes(nodes: AppNode[], edges: Edge[]) {
  if (nodes.length === 0) return [];

  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const nodeOrder = new Map(nodes.map((node, idx) => [node.id, idx]));
  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  for (const node of nodes) {
    inDegree.set(node.id, 0);
  }

  for (const edge of edges) {
    if (!nodeById.has(edge.source) || !nodeById.has(edge.target)) {
      continue;
    }
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
    const neighbors = adjacency.get(edge.source) ?? [];
    neighbors.push(edge.target);
    adjacency.set(edge.source, neighbors);
  }

  const queue = nodes
    .filter((node) => (inDegree.get(node.id) ?? 0) === 0)
    .sort((a, b) => (nodeOrder.get(a.id) ?? 0) - (nodeOrder.get(b.id) ?? 0))
    .map((node) => node.id);

  const levels = new Map<string, number>();

  while (queue.length > 0) {
    const id = queue.shift();
    if (!id) continue;

    const level = levels.get(id) ?? 0;
    const neighbors = adjacency.get(id) ?? [];

    for (const neighbor of neighbors) {
      const nextLevel = Math.max(levels.get(neighbor) ?? 0, level + 1);
      levels.set(neighbor, nextLevel);
      const nextDegree = (inDegree.get(neighbor) ?? 0) - 1;
      inDegree.set(neighbor, nextDegree);
      if (nextDegree === 0) {
        queue.push(neighbor);
      }
    }
  }

  let maxLevel = 0;
  levels.forEach((value) => {
    maxLevel = Math.max(maxLevel, value);
  });

  for (const node of nodes) {
    if (!levels.has(node.id)) {
      maxLevel += 1;
      levels.set(node.id, maxLevel);
    }
  }

  const grouped = new Map<number, AppNode[]>();
  for (const node of nodes) {
    const level = levels.get(node.id) ?? 0;
    const bucket = grouped.get(level) ?? [];
    bucket.push(node);
    grouped.set(level, bucket);
  }

  const sortedLevels = Array.from(grouped.keys()).sort((a, b) => a - b);
  const positioned: AppNode[] = [];

  for (const level of sortedLevels) {
    const bucket = grouped
      .get(level)!
      .sort((a, b) => (nodeOrder.get(a.id) ?? 0) - (nodeOrder.get(b.id) ?? 0));

    bucket.forEach((node, index) => {
      positioned.push({
        ...node,
        position: {
          x: level * NODE_X_GAP,
          y: index * NODE_Y_GAP,
        },
      });
    });
  }

  return positioned;
}

export default FlowEditor;
