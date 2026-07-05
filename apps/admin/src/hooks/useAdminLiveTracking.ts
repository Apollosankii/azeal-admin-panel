import { useQuery } from "@tanstack/react-query";
import { fetchLiveTracking } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";

/** Match rider broadcast cadence (15s) for live map pins. */
const LIVE_MAP_REFETCH_MS = 15_000;

export const adminLiveKeys = {
  all: ["admin-live"] as const,
  tracking: () => [...adminLiveKeys.all, "tracking"] as const,
};

export function useAdminLiveTracking() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  return useQuery({
    queryKey: adminLiveKeys.tracking(),
    queryFn: fetchLiveTracking,
    enabled: !mockMode && !!session,
    refetchInterval: LIVE_MAP_REFETCH_MS,
  });
}
