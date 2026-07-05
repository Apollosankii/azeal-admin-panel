import { useQuery } from "@tanstack/react-query";
import { fetchVehicles } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminVehicleKeys = {
  all: ["admin-vehicles"] as const,
  list: () => [...adminVehicleKeys.all, "list"] as const,
};

export function useAdminVehicles() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminVehicleKeys.list(),
    queryFn: fetchVehicles,
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}
