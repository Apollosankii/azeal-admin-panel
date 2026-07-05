import { useQuery } from "@tanstack/react-query";
import { fetchDashboardStats } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminDashboardKeys = {
  all: ["admin-dashboard"] as const,
  stats: () => [...adminDashboardKeys.all, "stats"] as const,
};

export function useAdminDashboardStats() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminDashboardKeys.stats(),
    queryFn: fetchDashboardStats,
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}
