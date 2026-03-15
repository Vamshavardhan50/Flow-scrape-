import { useQuery } from "@tanstack/react-query";
import { fetchExecution } from "@/api/executions";
import { fetchWorkflowExecutions } from "@/api/workflows";

export const EXECUTION_KEYS = {
  list: (workflowId: string) => ["executions", workflowId] as const,
  detail: (id: string) => ["execution", id] as const,
};

/** List executions for a workflow */
export function useExecutions(
  workflowId: string,
  params?: { limit?: number; offset?: number },
) {
  return useQuery({
    queryKey: [...EXECUTION_KEYS.list(workflowId), params],
    queryFn: () => fetchWorkflowExecutions(workflowId, params),
    enabled: !!workflowId,
    staleTime: 10_000,
  });
}

/** Single execution — polls every second when status is RUNNING or PENDING */
export function useExecution(id: string) {
  return useQuery({
    queryKey: EXECUTION_KEYS.detail(id),
    queryFn: () => fetchExecution(id),
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "RUNNING" || status === "PENDING" ? 1_000 : false;
    },
  });
}
