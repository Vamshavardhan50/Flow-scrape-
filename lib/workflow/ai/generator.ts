import { GoogleGenerativeAI } from "@google/generative-ai";
import { AppNode, TaskType } from "@/lib/types";
import { Edge } from "@xyflow/react";

const client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// Complete schema reference so the AI knows every node's exact input/output names
const NODE_SCHEMA = `
Available TaskTypes and their exact input/output field names:

LAUNCH_BROWSER (entry point, credits:5)
  inputs:  [{ name:"Website Url", type:"STRING", required:true, hideHandle:true }]
  outputs: [{ name:"Web page", type:"BROWSE_INSTANCE" }]

PAGE_TO_HTML (credits:2)
  inputs:  [{ name:"Web page", type:"BROWSE_INSTANCE", required:true }]
  outputs: [{ name:"HTML", type:"STRING" }, { name:"Web page", type:"BROWSE_INSTANCE" }]

EXTRACT_TEXT_FROM_ELEMENT (credits:2)
  inputs:  [{ name:"Html", type:"STRING", required:true }, { name:"Selector", type:"STRING", required:true }]
  outputs: [{ name:"Extracted Text", type:"STRING" }]

EXTRACT_DATA_WITH_AI (credits:3)
  inputs:  [{ name:"Content", type:"STRING", required:true }, { name:"Credentials", type:"CREDENTIAL", required:true }, { name:"Prompt", type:"STRING", required:true }]
  outputs: [{ name:"Extracted Data", type:"STRING" }]

FILL_INPUT (credits:1)
  inputs:  [{ name:"Web page", type:"BROWSE_INSTANCE", required:true }, { name:"Selector", type:"STRING", required:true }, { name:"Value", type:"STRING", required:true }]
  outputs: []

CLICK_ELEMENT (credits:1)
  inputs:  [{ name:"Web page", type:"BROWSE_INSTANCE", required:true }, { name:"Selector", type:"STRING", required:true }]
  outputs: []

WAIT_FOR_ELEMENT (credits:1)
  inputs:  [{ name:"Web page", type:"BROWSE_INSTANCE", required:true }, { name:"Selector", type:"STRING", required:true }, { name:"Visibility", type:"SELECT" }]
  outputs: []

NAVIGATE_URL (credits:2)
  inputs:  [{ name:"Web page", type:"BROWSE_INSTANCE", required:true }, { name:"URL", type:"STRING", required:true }]
  outputs: []

SCROLL_TO_ELEMENT (credits:1)
  inputs:  [{ name:"Web page", type:"BROWSE_INSTANCE", required:true }, { name:"Selector", type:"STRING", required:true }]
  outputs: []

DELIVER_VIA_WEBHOOK (credits:1)
  inputs:  [{ name:"Body", type:"STRING", required:true }, { name:"Target url", type:"STRING", required:true }]
  outputs: []

READ_PROPERTY_FROM_JSON (credits:1)
  inputs:  [{ name:"JSON", type:"STRING", required:true }, { name:"Property name", type:"STRING", required:true }]
  outputs: [{ name:"Property value", type:"STRING" }]

ADD_PROPERTY_TO_JSON (credits:1)
  inputs:  [{ name:"JSON", type:"STRING", required:true }, { name:"Property name", type:"STRING", required:true }, { name:"Property value", type:"STRING", required:true }]
  outputs: [{ name:"Updated JSON", type:"STRING" }]
`;

const SYSTEM_PROMPT = `You are an expert web scraping workflow architect for the FlowScrape platform.
Your job is to convert a user's scraping request into a valid workflow JSON definition.

${NODE_SCHEMA}

WORKFLOW DEFINITION RULES:
1. Every workflow MUST start with a LAUNCH_BROWSER node (isEntryPoint=true).
2. Nodes are positioned in a left-to-right layout: x increases by 350 per column, y starts at 0.
3. Edges connect node outputs to node inputs using exact field names as sourceHandle/targetHandle.
4. Each node has a unique UUID id (use simple incrementing IDs like "node-1", "node-2", etc.).
5. Node type is always "FlowScrapeNode" and dragHandle is always ".drag-handle".
6. Pre-fill known input values (URLs, selectors, prompts) in node data.inputs where possible.
7. For EXTRACT_DATA_WITH_AI, set Prompt to a specific extraction instruction.
8. For CSS selectors, use common real-world selectors for well-known sites.

RESPONSE FORMAT: Return ONLY valid JSON, no markdown, no explanation.
{
  "nodes": [AppNode],
  "edges": [Edge],
  "description": "Brief description of what this workflow does"
}

AppNode shape:
{
  "id": "node-N",
  "type": "FlowScrapeNode",
  "position": { "x": number, "y": number },
  "dragHandle": ".drag-handle",
  "data": {
    "type": "TASK_TYPE_ENUM",
    "inputs": { "Input Name": "value or empty string" }
  }
}

Edge shape:
{
  "id": "edge-N",
  "source": "node-id",
  "target": "node-id",
  "sourceHandle": "exact output field name",
  "targetHandle": "exact input field name"
}`;

export type GeneratedWorkflow = {
  nodes: AppNode[];
  edges: Edge[];
  description: string;
};

// Topological-sort based auto-layout: spaces nodes into columns by dependency depth
function layoutNodes(nodes: AppNode[], edges: Edge[]): AppNode[] {
  const NODE_WIDTH = 420;
  const NODE_HEIGHT = 180;
  const COL_GAP = 80;
  const ROW_GAP = 60;

  // Build depth map via BFS from roots
  const inDegree: Record<string, number> = {};
  const children: Record<string, string[]> = {};

  nodes.forEach((n) => {
    inDegree[n.id] = 0;
    children[n.id] = [];
  });

  edges.forEach((e) => {
    if (e.source && e.target) {
      inDegree[e.target] = (inDegree[e.target] ?? 0) + 1;
      children[e.source] = [...(children[e.source] ?? []), e.target];
    }
  });

  // Assign column (depth) to each node
  const depth: Record<string, number> = {};
  const queue = nodes.filter((n) => inDegree[n.id] === 0).map((n) => n.id);
  queue.forEach((id) => (depth[id] = 0));

  let head = 0;
  while (head < queue.length) {
    const id = queue[head++];
    (children[id] ?? []).forEach((childId) => {
      const newDepth = (depth[id] ?? 0) + 1;
      if (depth[childId] === undefined || depth[childId] < newDepth) {
        depth[childId] = newDepth;
      }
      if (!queue.includes(childId)) queue.push(childId);
    });
  }

  // Group nodes per column
  const columns: Record<number, string[]> = {};
  nodes.forEach((n) => {
    const col = depth[n.id] ?? 0;
    if (!columns[col]) columns[col] = [];
    columns[col].push(n.id);
  });

  // Assign positions
  const posMap: Record<string, { x: number; y: number }> = {};
  Object.entries(columns).forEach(([col, ids]) => {
    const colNum = Number(col);
    const x = colNum * (NODE_WIDTH + COL_GAP);
    const totalHeight = ids.length * NODE_HEIGHT + (ids.length - 1) * ROW_GAP;
    const startY = -totalHeight / 2;
    ids.forEach((id, rowIdx) => {
      posMap[id] = {
        x,
        y: startY + rowIdx * (NODE_HEIGHT + ROW_GAP),
      };
    });
  });

  return nodes.map((n) => ({
    ...n,
    position: posMap[n.id] ?? { x: 0, y: 0 },
  }));
}

export async function generateWorkflowFromPrompt(
  userPrompt: string,
): Promise<GeneratedWorkflow> {
  try {
    console.log("[AI Generator] Starting workflow generation for:", userPrompt);

    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not configured");
    }

    const model = client.getGenerativeModel({ model: "gemini-2.5-flash" });

    console.log("[AI Generator] Calling Gemini API...");
    const response = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [
            { text: SYSTEM_PROMPT },
            {
              text: `Create a scraping workflow for: "${userPrompt}"\n\nReturn only the JSON workflow definition.`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 2000,
      },
    });

    console.log("[AI Generator] Received response from Gemini");
    let raw = response.response.text();
    if (!raw) throw new Error("Empty response from Gemini API");

    // Strip markdown code fences if present (e.g. ```json\n...\n```)
    raw = raw.trim();
    if (raw.startsWith("```")) {
      raw = raw
        .replace(/^```(?:\w+)?\s*\n?/, "")
        .replace(/\n?```\s*$/, "")
        .trim();
      console.log("[AI Generator] Stripped markdown code fence from response");
    }

    console.log("[AI Generator] Parsing JSON response...");
    const parsed = JSON.parse(raw) as GeneratedWorkflow;

    // Validate minimum structure
    if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
      throw new Error("Invalid workflow structure returned by AI");
    }

    console.log("[AI Generator] Normalizing nodes and edges...");
    // Ensure all required node fields are present
    parsed.nodes = parsed.nodes.map((node, i) => ({
      id: node.id ?? `node-${i + 1}`,
      type: "FlowScrapeNode",
      dragHandle: ".drag-handle",
      position: node.position ?? { x: i * 350, y: 0 },
      data: {
        type: node.data?.type ?? TaskType.LAUNCH_BROWSER,
        inputs: node.data?.inputs ?? {},
      },
    }));

    parsed.edges = parsed.edges.map((edge, i) => ({
      ...edge,
      id: edge.id ?? `edge-${i + 1}`,
    }));

    // Apply graph-aware layout to prevent node overlap
    parsed.nodes = layoutNodes(parsed.nodes, parsed.edges);

    console.log("[AI Generator] Workflow generation completed successfully");
    return parsed;
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error("[AI Generator] Error:", errorMsg);
    throw new Error(`AI workflow generation failed: ${errorMsg}`);
  }
}
