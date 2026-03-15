import apiClient from "./client";
import { API_ROUTES } from "@/constants/api";
import type { ExecutionDetail } from "@/types";

export async function fetchExecution(id: string): Promise<ExecutionDetail> {
  const { data } = await apiClient.get(API_ROUTES.execution(id));
  return data.execution;
}
