// Replace with your actual Next.js server URL
// For local dev: use your machine's IP on the LAN (not localhost)
// e.g. "http://192.168.1.100:3000"
// For production: use your deployed URL
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

export const API_ROUTES = {
  dashboard: "/api/mobile/dashboard",
  workflows: "/api/mobile/workflows",
  workflow: (id: string) => `/api/mobile/workflows/${id}`,
  workflowRun: (id: string) => `/api/mobile/workflows/${id}/run`,
  workflowExecutions: (id: string) => `/api/mobile/workflows/${id}/executions`,
  execution: (id: string) => `/api/mobile/executions/${id}`,
  credentials: "/api/mobile/credentials",
  billing: "/api/mobile/billing",
} as const;
