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
    console.log("%c[FlowEditor] mount — workflow.id:", "color:#3b82f6;font-weight:bold", workflow.id, "| aiPrompt:", aiPrompt ?? "none");
    try {
      const flow = JSON.parse(workflow.definition);
      if (!flow) return;
      console.log("[FlowEditor] loaded definition — nodes:", flow.nodes?.length ?? 0, "edges:", flow.edges?.length ?? 0);
      setNodes(flow.nodes || []);
      setEdges(flow.edges || []);
      setTimeout(() => fitView(fitViewOptions), 50);
    } catch (err) {
      console.error("[FlowEditor] failed to parse workflow.definition:", err);
    }
  }, [workflow.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── AI generation trigger (once per mount) ───────────────────────
  useEffect(() => {
    console.log("%c[FlowEditor] aiPrompt effect — aiPrompt:", "color:#a855f7", aiPrompt, "| already started:", aiGenStarted.current);
    if (!aiPrompt || aiGenStarted.current) return;
    aiGenStarted.current = true;
    console.log("%c[FlowEditor] 5. Starting AI generation for workflow:", "color:#a855f7;font-weight:bold", workflow.id);
    runAiGeneration(aiPrompt);
  }, [aiPrompt]); // eslint-disable-line react-hooks/exhaustive-deps

  async function runAiGeneration(prompt: string) {
    try {
      console.log("%c[FlowEditor] 6. runAiGeneration — phase: thinking", "color:#a855f7;font-weight:bold");
      setAiPhase("thinking");

      console.log("%c[FlowEditor] 7. Calling applyAiGeneration (Gemini)...", "color:#a855f7;font-weight:bold");
      const result = await applyAiGeneration(workflow.id, prompt);
      console.log("%c[FlowEditor] 8. applyAiGeneration returned:", "color:#22c55e;font-weight:bold", { nodes: result.nodes.length, edges: result.edges.length });
      const { nodes: newNodes, edges: newEdges } = result;

      // Phase 2 — stagger nodes onto canvas
      setAiPhase("placing");
      setAiTotalCount(newNodes.length);
      setAiPlacedCount(0);
      console.log("%c[FlowEditor] 9. Stagger-placing", "color:#3b82f6;font-weight:bold", newNodes.length, "nodes...");

      for (let i = 0; i < newNodes.length; i++) {
        await delay(NODE_STAGGER_MS);
        const node: AppNode = {
          ...newNodes[i],
          data: { ...newNodes[i].data, isNew: true },
        };
        setNodes((prev) => [...prev, node]);
        setAiPlacedCount(i + 1);
      }

      // Clear entrance-animation flags
      await delay(450);
      setNodes(newNodes);

      // Add edges
      await delay(150);
      setEdges(newEdges.map((e) => ({ ...e, animated: true })));

      // Fit everything into view
      await delay(150);
      fitView({ ...fitViewOptions, duration: 700 });

      setAiPhase(null);
      console.log("%c[FlowEditor] 10. AI generation complete! Cleaning URL.", "color:#22c55e;font-weight:bold");
      router.replace(`/workflow/editor/${workflow.id}`);
      toast.success("Workflow built! Start editing.", { duration: 3000 });
    } catch (err) {
      console.error("%c[FlowEditor] ERROR in runAiGeneration:", "color:#ef4444;font-weight:bold", err);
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

export default FlowEditor;
