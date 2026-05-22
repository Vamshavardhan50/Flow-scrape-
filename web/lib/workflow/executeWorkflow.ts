import { revalidatePath } from "next/cache";
import "server-only";
import prisma from "../prisma";
import {
  AppNode,
  Enviornment,
  ExecutionEnviornment,
  ExecutionPhaseStatus,
  LogCollector,
  TaskParamType,
  WorkflowExecutionStatus,
} from "../types";
import { ExecutionPhase } from "@prisma/client";
import { TaskRegistry } from "./task/Registry";
import { ExecutorRegistry } from "./executor/Registry";
import { Browser, Page } from "puppeteer";
import { Edge } from "@xyflow/react";
import { createLogCollector } from "../log";
import { createExecutionNotification } from "@/actions/notifications";
import { backendEventBus } from "@/lib/backend/event-bus";
import { browserPool } from "./browserPool";

const PHASE_MAX_RETRIES = Number(
  process.env.EXECUTION_PHASE_MAX_RETRIES ?? "2",
);

type PhaseExecutionResult = {
  success: boolean;
  creditsConsumed: number;
};

function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function nodeNeedsBrowser(nodeType: string) {
  return [
    "LAUNCH_BROWSER",
    "NAVIGATE_URL",
    "CLICK_ELEMENT",
    "WAIT_FOR_ELEMENT",
    "PAGE_TO_HTML",
    "SCROLL_TO_ELEMENT",
    "FILL_INPUT",
    "SELF_HEALING_EXTRACTOR",
  ].includes(nodeType);
}

export async function executeWorkflow(executionId: string, nextRunAt?: Date) {
  const execution = await prisma.workflowExecution.findUnique({
    where: {
      id: executionId,
    },
    include: {
      workflow: true,
      phases: {
        orderBy: {
          number: "asc",
        },
      },
    },
  });

  if (!execution) {
    throw new Error("Execution not found");
  }

  const parsedDefinition = safeJsonParse<{ edges: Edge[] }>(
    execution.definition,
    { edges: [] },
  );
  const edges = parsedDefinition.edges ?? [];

  const enviornment = { phases: {} };

  backendEventBus.emit("execution-started", {
    executionId,
    workflowId: execution.workflowId,
    userId: execution.userId,
    timestamp: new Date().toISOString(),
  });

  await initializeWorkflowExecution(
    executionId,
    execution.workflowId,
    nextRunAt,
  );
  await initializePhaseStatuses(execution);

  let executionFailed = false;
  let creditsConsumed = 0;

  const groupedPhases = groupPhases(execution.phases);

  for (const phaseGroup of groupedPhases) {
    const hasBrowserCriticalNode = phaseGroup.some((phase) => {
      const parsedNode = safeJsonParse<AppNode | null>(phase.node, null);
      return parsedNode ? nodeNeedsBrowser(parsedNode.data.type) : false;
    });

    const runGroup = async () => {
      if (hasBrowserCriticalNode && phaseGroup.length > 1) {
        const sequentialResults: PhaseExecutionResult[] = [];
        for (const phase of phaseGroup) {
          const result = await executeWorkflowPhaseWithRetry(
            phase,
            enviornment,
            edges,
            execution.userId,
            execution.workflowId,
            execution.id,
          );
          sequentialResults.push(result);
          if (!result.success) {
            break;
          }
        }
        return sequentialResults;
      }

      return Promise.all(
        phaseGroup.map((phase) =>
          executeWorkflowPhaseWithRetry(
            phase,
            enviornment,
            edges,
            execution.userId,
            execution.workflowId,
            execution.id,
          ),
        ),
      );
    };

    const phaseResults = await runGroup();
    creditsConsumed += phaseResults.reduce(
      (sum, item) => sum + item.creditsConsumed,
      0,
    );

    if (phaseResults.some((item) => !item.success)) {
      executionFailed = true;
      break;
    }
  }

  await finalizeWorkflowExecution(
    executionId,
    execution.workflowId,
    executionFailed,
    creditsConsumed,
  );

  backendEventBus.emit(
    executionFailed ? "execution-failed" : "execution-completed",
    {
      executionId,
      workflowId: execution.workflowId,
      userId: execution.userId,
      creditsConsumed,
      timestamp: new Date().toISOString(),
    },
  );

  // Create in-app notification
  try {
    await createExecutionNotification({
      userId: execution.userId,
      workflowId: execution.workflowId,
      executionId,
      workflowName: execution.workflow.name,
      status: executionFailed ? "FAILED" : "COMPLETED",
    });
  } catch {
    // Notification failure must not affect execution result
  }

  await cleanupEnviornment(enviornment);

  revalidatePath(`/workflow/runs`);
}

function groupPhases(phases: ExecutionPhase[]) {
  const grouped = new Map<number, ExecutionPhase[]>();

  for (const phase of phases) {
    const existing = grouped.get(phase.number) ?? [];
    existing.push(phase);
    grouped.set(phase.number, existing);
  }

  return Array.from(grouped.entries())
    .sort((a, b) => a[0] - b[0])
    .map((item) => item[1]);
}

async function initializeWorkflowExecution(
  executionId: string,
  workflowId: string,
  nextRunAt?: Date,
) {
  await prisma.workflowExecution.update({
    where: {
      id: executionId,
    },
    data: {
      startedAt: new Date(),
      status: WorkflowExecutionStatus.RUNNING,
    },
  });
  await prisma.workflow.update({
    where: {
      id: workflowId,
    },
    data: {
      lastRunAt: new Date(),
      lastRunStatus: WorkflowExecutionStatus.RUNNING,
      lastRunId: executionId,
      ...(nextRunAt && { nextRunAt }),
    },
  });
}

async function initializePhaseStatuses(execution: {
  phases: { id: string }[];
}) {
  await prisma.executionPhase.updateMany({
    where: {
      id: {
        in: execution.phases.map((phase) => phase.id),
      },
    },
    data: {
      status: ExecutionPhaseStatus.PENDING,
    },
  });
}

async function finalizeWorkflowExecution(
  executionId: string,
  workflowId: string,
  executionFailed: boolean,
  creditsConsumed: number,
) {
  const finalStatus = executionFailed
    ? WorkflowExecutionStatus.FAILED
    : WorkflowExecutionStatus.COMPLETED;

  await prisma.workflowExecution.update({
    where: {
      id: executionId,
    },
    data: {
      status: finalStatus,
      completedAt: new Date(),
      creditsConsumed,
    },
  });

  await prisma.workflow
    .update({
      where: {
        id: workflowId,
        lastRunId: executionId,
      },
      data: {
        lastRunStatus: finalStatus,
      },
    })
    .catch((err) => {
      // Ignoring the error
      // This means that we have triggred other runs for this workflow, while an execution was running
    });
}

async function executeWorkflowPhaseWithRetry(
  phase: ExecutionPhase,
  enviornment: Enviornment,
  edges: Edge[],
  userId: string,
  workflowId: string,
  executionId: string,
): Promise<PhaseExecutionResult> {
  const startedAt = new Date();
  const logCollector = createLogCollector();

  const node = safeJsonParse<AppNode | null>(phase.node, null);
  if (!node) {
    logCollector.error("Invalid node payload for execution phase");
    await finalizePhase(
      phase.id,
      false,
      {},
      0,
      logCollector,
      workflowId,
      executionId,
      userId,
      phase.number,
      phase.name,
      "UNKNOWN",
    );
    return { success: false, creditsConsumed: 0 };
  }

  const setup = setupEnviornmentForPhase(node, enviornment, edges);
  if (!setup.success) {
    logCollector.error(
      `Missing required inputs: ${setup.missingInputs.join(", ")}`,
    );
    await finalizePhase(
      phase.id,
      false,
      enviornment.phases[node.id]?.outputs ?? {},
      0,
      logCollector,
      workflowId,
      executionId,
      userId,
      phase.number,
      phase.name,
      node.data.type,
    );
    return { success: false, creditsConsumed: 0 };
  }

  backendEventBus.emit("execution-phase-started", {
    executionId,
    workflowId,
    userId,
    phase: phase.number,
    phaseId: phase.id,
    phaseName: phase.name,
    nodeId: node.id,
    nodeType: node.data.type,
    timestamp: new Date().toISOString(),
  });

  await prisma.executionPhase.update({
    where: {
      id: phase.id,
    },
    data: {
      status: ExecutionPhaseStatus.RUNNING,
      startedAt,
      inputs: JSON.stringify(enviornment.phases[node.id].inputs),
    },
  });

  const creditsRequired = TaskRegistry[node.data.type]?.credits ?? 0;

  const canRun = await decrementCredits(userId, creditsRequired, logCollector);
  if (!canRun) {
    await finalizePhase(
      phase.id,
      false,
      enviornment.phases[node.id].outputs,
      0,
      logCollector,
      workflowId,
      executionId,
      userId,
      phase.number,
      phase.name,
      node.data.type,
    );
    return { success: false, creditsConsumed: 0 };
  }

  let success = false;

  for (let attempt = 0; attempt <= PHASE_MAX_RETRIES; attempt += 1) {
    enviornment.phases[node.id].outputs = {};

    success = await executePhase(node, enviornment, logCollector);
    if (success) {
      break;
    }

    if (attempt < PHASE_MAX_RETRIES) {
      logCollector.info(
        `Retrying phase attempt ${attempt + 2} of ${PHASE_MAX_RETRIES + 1}`,
      );
      await new Promise((resolve) => setTimeout(resolve, 120 * (attempt + 1)));
    }
  }

  const outputs = enviornment.phases[node.id].outputs;

  await finalizePhase(
    phase.id,
    success,
    outputs,
    creditsRequired,
    logCollector,
    workflowId,
    executionId,
    userId,
    phase.number,
    phase.name,
    node.data.type,
  );

  return {
    success,
    creditsConsumed: creditsRequired,
  };
}

async function finalizePhase(
  phaseId: string,
  success: boolean,
  outputs: Record<string, string>,
  creditsConsumed: number,
  logCollector: LogCollector,
  workflowId: string,
  executionId: string,
  userId: string,
  phaseNumber: number,
  phaseName: string,
  nodeType: string,
) {
  const finalStatus = success
    ? ExecutionPhaseStatus.COMPLETED
    : ExecutionPhaseStatus.FAILED;

  await prisma.executionPhase.update({
    where: {
      id: phaseId,
    },
    data: {
      status: finalStatus,
      completedAt: new Date(),
      outputs: JSON.stringify(outputs),
      creditsConsumed,
      logs: {
        createMany: {
          data: logCollector.getAll().map((log) => ({
            message: log.message,
            timestamp: log.timeStamp,
            logLevel: log.level,
          })),
        },
      },
    },
  });

  backendEventBus.emit(
    success ? "execution-phase-completed" : "execution-phase-failed",
    {
      executionId,
      workflowId,
      userId,
      phase: phaseNumber,
      phaseId,
      phaseName,
      nodeType,
      status: finalStatus,
      creditsConsumed,
      outputs,
      timestamp: new Date().toISOString(),
    },
  );

  for (const log of logCollector.getAll()) {
    backendEventBus.emit("execution-log", {
      executionId,
      workflowId,
      userId,
      phase: phaseNumber,
      phaseId,
      phaseName,
      nodeType,
      level: log.level,
      message: log.message,
      timestamp: log.timeStamp.toISOString(),
    });
  }
}

async function executePhase(
  node: AppNode,
  enviornment: Enviornment,
  logCollector: LogCollector,
): Promise<boolean> {
  const runFc =
    ExecutorRegistry[node.data.type as keyof typeof ExecutorRegistry];
  if (!runFc) {
    logCollector.error(`Executor not found for ${node.data.type}`);
    return false;
  }

  const executionEnviornment: ExecutionEnviornment<any> =
    createExecutionEnviornment(node, enviornment, logCollector);

  return await runFc(executionEnviornment);
}

function setupEnviornmentForPhase(
  node: AppNode,
  enviornment: Enviornment,
  edges: Edge[],
): { success: boolean; missingInputs: string[] } {
  enviornment.phases[node.id] = {
    inputs: {},
    outputs: {},
  };

  const task = TaskRegistry[node.data.type];
  if (!task) {
    return { success: false, missingInputs: ["task"] };
  }

  const inputs = task.inputs;
  const missingInputs: string[] = [];

  for (const input of inputs) {
    if (input.type === TaskParamType.BROWSE_INSTANCE) continue;
    const inputValue = node.data.inputs[input.name];

    if (
      inputValue !== undefined &&
      inputValue !== null &&
      `${inputValue}`.length > 0
    ) {
      // Input value is defined by user
      enviornment.phases[node.id].inputs[input.name] = String(inputValue);
      continue;
    }

    // The input value is coming form ouptut of previous node

    const connectedEdge = edges.find(
      (edge) => edge.target === node.id && edge.targetHandle === input.name,
    );

    if (!connectedEdge) {
      if (input.required) {
        missingInputs.push(input.name);
      }
      continue;
    }

    const sourcePhase = enviornment.phases[connectedEdge.source];
    const outputValue = sourcePhase?.outputs[connectedEdge.sourceHandle ?? ""];

    if (
      outputValue === undefined ||
      outputValue === null ||
      `${outputValue}`.length === 0
    ) {
      if (input.required) {
        missingInputs.push(input.name);
      }
      continue;
    }

    enviornment.phases[node.id].inputs[input.name] = outputValue;
  }

  return {
    success: missingInputs.length === 0,
    missingInputs,
  };
}

function createExecutionEnviornment(
  node: AppNode,
  enviornment: Enviornment,
  logCollector: LogCollector,
): ExecutionEnviornment<any> {
  return {
    getInput: (name: string) => enviornment.phases[node.id]?.inputs[name],
    setOutput: (name: string, value: string) => {
      enviornment.phases[node.id].outputs[name] = value;
    },
    getBrowser: () => enviornment.browser,
    setBrowser: (browser: Browser) => {
      enviornment.browser = browser;
    },
    setPage: (page: Page) => (enviornment.page = page),
    getPage: () => enviornment.page,
    log: logCollector,
  };
}

async function cleanupEnviornment(enviornment: Enviornment) {
  if (enviornment.page && !enviornment.page.isClosed()) {
    await enviornment.page.close().catch(() => undefined);
  }

  if (enviornment.browser) {
    await browserPool.release(enviornment.browser);
  }
}

async function decrementCredits(
  userId: string,
  amount: number,
  logCollector: LogCollector,
) {
  if (amount <= 0) {
    return true;
  }

  try {
    const updated = await prisma.userBalance.updateMany({
      where: {
        userId,
        credits: {
          gte: amount,
        },
      },
      data: {
        credits: { decrement: amount },
      },
    });

    if (updated.count === 0) {
      logCollector.error("Insufficient balance");
      return false;
    }

    return true;
  } catch (error) {
    logCollector.error("Insufficient balance");
    // user does not have sufficient balance
    return false;
  }
}
