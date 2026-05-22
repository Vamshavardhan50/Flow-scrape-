import { AppNode } from "@/lib/types";

export type FlowEdge = {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
};

export type FlowNode = AppNode & {
  id: string;
  type: string;
  dragHandle?: string;
  position: {
    x: number;
    y: number;
  };
};

export type WorkflowIntent = {
  prompt: string;
  objective: string;
  targetUrl?: string;
  selectors: string[];
  wantsExport: boolean;
  wantsAi: boolean;
  wantsLoop: boolean;
  confidence: number;
};

export type PlannerStepType =
  | "launch"
  | "navigate"
  | "wait"
  | "click"
  | "extract"
  | "loop"
  | "ai"
  | "export";

export type PlannerStep = {
  id: string;
  type: PlannerStepType;
  payload: Record<string, unknown>;
  dependsOn: string[];
};

export type GenerationGraph = {
  nodes: FlowNode[];
  edges: FlowEdge[];
};

export type WorkflowGenerationChunk = {
  index: number;
  totalHint: number;
  node: FlowNode;
  edge?: FlowEdge;
};
