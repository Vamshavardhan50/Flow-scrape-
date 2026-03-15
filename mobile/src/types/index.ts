// ─── Shared Enums ──────────────────────────────────────────────────────────
export type WorkflowStatus = "DRAFT" | "PUBLISHED";
export type ExecutionStatus = "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
export type PhaseStatus =
  | "CREATED"
  | "PENDING"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED";
export type ExecutionTrigger = "MANUAL" | "CRON";
export type LogLevel = "info" | "error";

// ─── Domain Models ─────────────────────────────────────────────────────────
export interface Workflow {
  id: string;
  name: string;
  description?: string | null;
  status: WorkflowStatus;
  creditsCost: number;
  cron?: string | null;
  nextRunAt?: string | null;
  lastRunAt?: string | null;
  lastRunStatus?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowDetail extends Workflow {
  executions: ExecutionSummary[];
}

export interface ExecutionSummary {
  id: string;
  workflowId: string;
  workflowName?: string;
  status: ExecutionStatus;
  trigger: ExecutionTrigger;
  creditsConsumed: number;
  createdAt: string;
  startedAt?: string | null;
  completedAt?: string | null;
}

export interface ExecutionPhase {
  id: string;
  number: number;
  name: string;
  status: PhaseStatus;
  startedAt?: string | null;
  completedAt?: string | null;
  creditsConsumed?: number | null;
  logs: ExecutionLog[];
}

export interface ExecutionLog {
  id: string;
  logLevel: LogLevel;
  message: string;
  timestamp: string;
}

export interface ExecutionDetail extends ExecutionSummary {
  definition: string;
  phases: ExecutionPhase[];
}

export interface Credential {
  id: string;
  name: string;
  createdAt: string;
}

export interface CreditPack {
  id: string;
  name: string;
  label: string;
  credits: number;
  price: number;
}

export interface Purchase {
  id: string;
  description: string;
  amount: number;
  currency: string;
  date: string;
}

export interface ScheduledWorkflow {
  id: string;
  name: string;
  cron: string;
  nextRunAt: string | null;
}

// ─── API Response Shapes ───────────────────────────────────────────────────
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface DashboardStats {
  totalWorkflows: number;
  publishedWorkflows: number;
  availableCredits: number;
  monthExecutions: number;
  successCount: number;
  failedCount: number;
  totalCreditsUsed: number;
  successRate: number;
}

export interface DashboardData {
  stats: DashboardStats;
  recentExecutions: ExecutionSummary[];
  scheduledWorkflows: ScheduledWorkflow[];
}

export interface BillingData {
  availableCredits: number;
  purchases: Purchase[];
  creditPacks: CreditPack[];
}

// ─── UI Helpers ───────────────────────────────────────────────────────────
export interface Tab {
  name: string;
  title: string;
  icon: string;
  focusedIcon: string;
}
