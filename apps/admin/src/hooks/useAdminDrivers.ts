import { useQuery } from "@tanstack/react-query";
import { fetchDrivers } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminDriverKeys = {
  all: ["admin-drivers"] as const,
  list: () => [...adminDriverKeys.all, "list"] as const,
};

export function useAdminDrivers() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminDriverKeys.list(),
    queryFn: fetchDrivers,
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}
