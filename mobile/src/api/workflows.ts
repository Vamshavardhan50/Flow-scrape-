import apiClient from "./client";
import { API_ROUTES } from "@/constants/api";
import type { Workflow, WorkflowDetail } from "@/types";

export async function fetchWorkflows(params?: {
  status?: string;
  limit?: number;
  offset?: number;
}): Promise<{ workflows: Workflow[]; total: number }> {
  const { data } = await apiClient.get(API_ROUTES.workflows, { params });
  return data;
}

export async function fetchWorkflow(id: string): Promise<WorkflowDetail> {
  const { data } = await apiClient.get(API_ROUTES.workflow(id));
  return data.workflow;
}

export async function fetchWorkflowExecutions(
  workflowId: string,
  params?: { limit?: number; offset?: number },
): Promise<{ executions: any[]; total: number }> {
  const { data } = await apiClient.get(
    API_ROUTES.workflowExecutions(workflowId),
    { params },
  );
  return data;
}
