import { useQuery } from "@tanstack/react-query";
import { fetchDashboardCharts } from "@/lib/api";
import type { AdminChartPoint } from "@/lib/api/mappers";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminChartsKeys = {
  all: ["admin-charts"] as const,
  revenue: () => [...adminChartsKeys.all, "revenue"] as const,
};

export function useAdminDashboardCharts() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery<AdminChartPoint[]>({
    queryKey: adminChartsKeys.revenue(),
    queryFn: () => fetchDashboardCharts(7),
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}
