import apiClient from "./client";
import { API_ROUTES } from "@/constants/api";
import type { DashboardData } from "@/types";

export async function fetchDashboard(): Promise<DashboardData> {
  const { data } = await apiClient.get(API_ROUTES.dashboard);
  return data;
}
