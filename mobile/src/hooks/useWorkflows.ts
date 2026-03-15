import { useQuery } from "@tanstack/react-query";
import { fetchWorkflows, fetchWorkflow } from "@/api/workflows";

export const WORKFLOW_KEYS = {
  all: ["workflows"] as const,
  detail: (id: string) => ["workflows", id] as const,
};

export function useWorkflows(params?: {
  status?: string;
  limit?: number;
  offset?: number;
}) {
  return useQuery({
    queryKey: [...WORKFLOW_KEYS.all, params],
    queryFn: () => fetchWorkflows(params),
    staleTime: 30_000,
  });
}

export function useWorkflow(id: string) {
  return useQuery({
    queryKey: WORKFLOW_KEYS.detail(id),
    queryFn: () => fetchWorkflow(id),
    staleTime: 20_000,
    enabled: !!id,
  });
}
