import { useQuery } from "@tanstack/react-query";
import { fetchDashboard } from "@/api/analytics";

export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: fetchDashboard,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}
