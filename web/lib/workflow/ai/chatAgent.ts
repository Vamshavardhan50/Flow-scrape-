import { TTLCache } from "@/lib/backend/cache";
import { TaskType } from "@/lib/types";
import { FlowEdge, FlowNode } from "./agent/types";

export type WorkflowDefinition = {
  nodes: FlowNode[];
  edges: FlowEdge[];
};

export type ChatAgentResolution = {
  response: string;
  workflow: WorkflowDefinition | null;
  confidence: number;
};

type CachedChatAgentResolution = {
  response: string;
  workflow: WorkflowDefinition | null;
  confidence: number;
};

const chatResolutionCache = new TTLCache<CachedChatAgentResolution>(
  1500,
  45_000,
);

const PAGE_CARRYING_NODE_TYPES = new Set<TaskType>([
  TaskType.LAUNCH_BROWSER,
  TaskType.NAVIGATE_URL,
  TaskType.WAIT_FOR_ELEMENT,
  TaskType.CLICK_ELEMENT,
  TaskType.FILL_INPUT,
  TaskType.SCROLL_TO_ELEMENT,
  TaskType.PAGE_TO_HTML,
  TaskType.SELF_HEALING_EXTRACTOR,
]);

const DATA_OUTPUT_HANDLE_BY_TYPE: Partial<Record<TaskType, string>> = {
  [TaskType.EXTRACT_DATA_WITH_AI]: "Extracted Data",
  [TaskType.EXTRACT_TEXT_FROM_ELEMENT]: "Extracted Text",
  [TaskType.READ_PROPERTY_FROM_JSON]: "Property Value",
  [TaskType.ADD_PROPERTY_TO_JSON]: "Updated JSON",
  [TaskType.EXPORT_TO_CSV]: "CSV",
  [TaskType.PAGE_TO_HTML]: "HTML",
};

function hashString(value: string) {
  let hashValue = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hashValue ^= value.charCodeAt(i);
    hashValue = Math.imul(hashValue, 16777619);
  }
  return `h${(hashValue >>> 0).toString(16)}`;
}

export function buildChatAgentCacheKey(
  workflowId: string,
  message: string,
  currentDefinition: string,
) {
  return [
    "chat-agent",
    workflowId,
    hashString(message.trim().toLowerCase()),
    hashString(currentDefinition),
  ].join(":");
}

export function getCachedChatAgentResolution(key: string) {
  return chatResolutionCache.get(key);
}

export function setCachedChatAgentResolution(
  key: string,
  resolution: CachedChatAgentResolution,
) {
  chatResolutionCache.set(key, resolution);
}

function parseWorkflowDefinition(
  currentDefinition: string,
): WorkflowDefinition {
  let parsed: unknown;

  try {
    parsed = JSON.parse(currentDefinition);
  } catch {
    return { nodes: [], edges: [] };
  }

  const raw = (parsed ?? {}) as {
    nodes?: unknown;
    edges?: unknown;
  };

  const nodes = Array.isArray(raw.nodes)
    ? (raw.nodes as FlowNode[]).map((node) => ({
        ...node,
        position: node?.position ?? { x: 0, y: 0 },
        data: {
          ...node?.data,
          inputs: {
            ...(node?.data?.inputs ?? {}),
          },
        },
      }))
    : [];

  const edges = Array.isArray(raw.edges)
    ? (raw.edges as FlowEdge[]).map((edge) => ({ ...edge }))
    : [];

  return { nodes, edges };
}

function extractUrl(message: string) {
  const match = message.match(/https?:\/\/[^\s"']+/i);
  return match?.[0];
}

function extractSelector(message: string) {
  const quoted = message.match(/["']([^"']+)["']/)?.[1]?.trim();
  if (quoted) {
    return quoted;
  }

  const css = message.match(/([.#][a-zA-Z0-9_-]+(?:\s+[.#]?[a-zA-Z0-9_-]+)*)/);
  return css?.[1]?.trim();
}

function nextNodeId(nodes: FlowNode[]) {
  let maxNodeNumber = 0;
  for (const node of nodes) {
    const numeric = Number(node.id?.replace("node-", ""));
    if (Number.isFinite(numeric)) {
      maxNodeNumber = Math.max(maxNodeNumber, numeric);
    }
  }
  return `node-${maxNodeNumber + 1}`;
}

function nextEdgeId(edges: FlowEdge[]) {
  let maxEdgeNumber = 0;
  for (const edge of edges) {
    const numeric = Number(edge.id?.replace("edge-", ""));
    if (Number.isFinite(numeric)) {
      maxEdgeNumber = Math.max(maxEdgeNumber, numeric);
    }
  }
  return `edge-${maxEdgeNumber + 1}`;
}

function maxNodeX(nodes: FlowNode[]) {
  if (nodes.length === 0) {
    return -340;
  }
  return nodes.reduce(
    (max, node) => Math.max(max, node.position?.x ?? 0),
    -340,
  );
}

function appendNode(
  definition: WorkflowDefinition,
  taskType: TaskType,
  inputs: Record<string, string>,
  y = 0,
) {
  const node: FlowNode = {
    id: nextNodeId(definition.nodes),
    type: "FlowScrapeNode",
    dragHandle: ".drag-handle",
    position: {
      x: maxNodeX(definition.nodes) + 340,
      y,
    },
    data: {
      type: taskType,
      inputs,
    },
  };

  definition.nodes.push(node);
  return node;
}

function appendEdge(
  definition: WorkflowDefinition,
  source: string,
  target: string,
  sourceHandle: string,
  targetHandle: string,
) {
  const edge: FlowEdge = {
    id: nextEdgeId(definition.edges),
    source,
    target,
    sourceHandle,
    targetHandle,
  };

  definition.edges.push(edge);
  return edge;
}

function findLatestPageSource(nodes: FlowNode[]) {
  for (let i = nodes.length - 1; i >= 0; i -= 1) {
    const node = nodes[i];
    if (PAGE_CARRYING_NODE_TYPES.has(node.data.type as TaskType)) {
      return {
        node,
        handle: "Web page",
      };
    }
  }

  return null;
}

function findLatestDataSource(nodes: FlowNode[]) {
  for (let i = nodes.length - 1; i >= 0; i -= 1) {
    const node = nodes[i];
    const handle = DATA_OUTPUT_HANDLE_BY_TYPE[node.data.type as TaskType];
    if (handle) {
      return {
        node,
        handle,
      };
    }
  }

  return null;
}

function addWebhookStep(message: string, currentDefinition: string) {
  const definition = parseWorkflowDefinition(currentDefinition);
  const dataSource = findLatestDataSource(definition.nodes);
  const targetUrl = extractUrl(message) ?? "https://example.com/webhook";

  const webhookNode = appendNode(
    definition,
    TaskType.DELIVER_VIA_WEBHOOK,
    {
      "Target url": targetUrl,
      ...(dataSource ? {} : { Body: "{}" }),
    },
    dataSource?.node.position?.y ?? 0,
  );

  if (dataSource) {
    appendEdge(
      definition,
      dataSource.node.id,
      webhookNode.id,
      dataSource.handle,
      "Body",
    );
  }

  return {
    response: `Added a webhook delivery step${targetUrl ? ` to ${targetUrl}` : ""}.`,
    workflow: definition,
    confidence: 0.94,
  } satisfies ChatAgentResolution;
}

function addExportStep(currentDefinition: string) {
  const definition = parseWorkflowDefinition(currentDefinition);
  const dataSource = findLatestDataSource(definition.nodes);

  if (!dataSource) {
    return {
      response:
        "I could not find extracted data to export yet. Add an extraction step first, then ask me to export to CSV.",
      workflow: null,
      confidence: 0.75,
    } satisfies ChatAgentResolution;
  }

  const exportNode = appendNode(
    definition,
    TaskType.EXPORT_TO_CSV,
    {},
    dataSource.node.position?.y ?? 0,
  );

  appendEdge(
    definition,
    dataSource.node.id,
    exportNode.id,
    dataSource.handle,
    "Data",
  );

  return {
    response:
      "Added an Export to CSV step and wired it to your latest extracted data.",
    workflow: definition,
    confidence: 0.95,
  } satisfies ChatAgentResolution;
}

function addWaitStep(message: string, currentDefinition: string) {
  const definition = parseWorkflowDefinition(currentDefinition);
  const pageSource = findLatestPageSource(definition.nodes);

  if (!pageSource) {
    return {
      response:
        "I could not find a browser/page node to attach a wait step. Add a browser launch step first.",
      workflow: null,
      confidence: 0.74,
    } satisfies ChatAgentResolution;
  }

  const selector = extractSelector(message) ?? "body";
  const visibility = /hidden|disappear|gone/i.test(message)
    ? "hidden"
    : "visible";

  const waitNode = appendNode(
    definition,
    TaskType.WAIT_FOR_ELEMENT,
    {
      Selector: selector,
      Visiblity: visibility,
    },
    pageSource.node.position?.y ?? 0,
  );

  appendEdge(
    definition,
    pageSource.node.id,
    waitNode.id,
    pageSource.handle,
    "Web page",
  );

  return {
    response: `Added a wait step for selector "${selector}" (${visibility}).`,
    workflow: definition,
    confidence: 0.93,
  } satisfies ChatAgentResolution;
}

function addClickStep(message: string, currentDefinition: string) {
  const definition = parseWorkflowDefinition(currentDefinition);
  const pageSource = findLatestPageSource(definition.nodes);

  if (!pageSource) {
    return {
      response:
        "I could not find a browser/page node to attach a click step. Add a browser launch step first.",
      workflow: null,
      confidence: 0.74,
    } satisfies ChatAgentResolution;
  }

  const selector = extractSelector(message) ?? "button";

  const clickNode = appendNode(
    definition,
    TaskType.CLICK_ELEMENT,
    {
      Selector: selector,
    },
    pageSource.node.position?.y ?? 0,
  );

  appendEdge(
    definition,
    pageSource.node.id,
    clickNode.id,
    pageSource.handle,
    "Web page",
  );

  return {
    response: `Added a click step for selector "${selector}".`,
    workflow: definition,
    confidence: 0.92,
  } satisfies ChatAgentResolution;
}

function addNavigateStep(message: string, currentDefinition: string) {
  const definition = parseWorkflowDefinition(currentDefinition);
  const pageSource = findLatestPageSource(definition.nodes);
  const url = extractUrl(message);

  if (!url) {
    return {
      response:
        "I can add a navigation step, but I need a URL. Example: navigate to https://example.com/products",
      workflow: null,
      confidence: 0.72,
    } satisfies ChatAgentResolution;
  }

  const navigateNode = appendNode(
    definition,
    TaskType.NAVIGATE_URL,
    {
      Url: url,
    },
    pageSource?.node.position?.y ?? 0,
  );

  if (pageSource) {
    appendEdge(
      definition,
      pageSource.node.id,
      navigateNode.id,
      pageSource.handle,
      "Web page",
    );
  }

  return {
    response: `Added a navigation step to ${url}.`,
    workflow: definition,
    confidence: 0.94,
  } satisfies ChatAgentResolution;
}

function addExtractStep(message: string, currentDefinition: string) {
  const definition = parseWorkflowDefinition(currentDefinition);
  const pageSource = findLatestPageSource(definition.nodes);

  if (!pageSource) {
    return {
      response:
        "I could not find a browser/page node to extract from. Add a browser launch or navigation step first.",
      workflow: null,
      confidence: 0.73,
    } satisfies ChatAgentResolution;
  }

  const selector = extractSelector(message) ?? "body";

  const htmlNode = appendNode(
    definition,
    TaskType.PAGE_TO_HTML,
    {},
    pageSource.node.position?.y ?? 0,
  );

  appendEdge(
    definition,
    pageSource.node.id,
    htmlNode.id,
    pageSource.handle,
    "Web page",
  );

  const extractNode = appendNode(
    definition,
    TaskType.EXTRACT_TEXT_FROM_ELEMENT,
    {
      Selector: selector,
    },
    htmlNode.position?.y ?? 0,
  );

  appendEdge(definition, htmlNode.id, extractNode.id, "HTML", "Html");

  return {
    response: `Added HTML extraction and text extraction for selector "${selector}".`,
    workflow: definition,
    confidence: 0.9,
  } satisfies ChatAgentResolution;
}

export function runWorkflowFastPathAgent(
  message: string,
  currentDefinition: string,
): ChatAgentResolution | null {
  const lower = message.toLowerCase();

  if (/(what can you do|help|commands?)/i.test(lower)) {
    return {
      response:
        "I can do fast workflow edits such as: add wait selector, click selector, navigate to URL, export to CSV, and add webhook delivery.",
      workflow: null,
      confidence: 0.99,
    };
  }

  if (/(webhook|callback|post results)/i.test(lower)) {
    return addWebhookStep(message, currentDefinition);
  }

  if (/(export|csv|download)/i.test(lower)) {
    return addExportStep(currentDefinition);
  }

  if (/(navigate|open|go to|visit)/i.test(lower)) {
    return addNavigateStep(message, currentDefinition);
  }

  if (/(wait|until.*appear|until.*visible)/i.test(lower)) {
    return addWaitStep(message, currentDefinition);
  }

  if (/(click|tap|press)/i.test(lower)) {
    return addClickStep(message, currentDefinition);
  }

  if (/(extract|scrape|get text|read text)/i.test(lower)) {
    return addExtractStep(message, currentDefinition);
  }

  return null;
}
