import apiClient from "./client";

export interface MobileTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  usageCount: number;
  averageRating: number | null;
  nodeCount: number;
  authorName?: string;
  createdAt: string;
}

export async function fetchPublicTemplates(params?: {
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
}) {
  const res = await apiClient.get<{
    templates: MobileTemplate[];
    total: number;
  }>("/api/mobile/templates", { params });
  return res.data;
}

export async function forkTemplate(templateId: string) {
  const res = await apiClient.post<{ workflowId: string }>(
    `/api/mobile/templates/${templateId}/fork`,
  );
  return res.data;
}
