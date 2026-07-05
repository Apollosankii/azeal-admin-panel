import { useQuery } from "@tanstack/react-query";
import { fetchRideDetail } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminRideDetailKeys = {
  all: ["admin-ride-detail"] as const,
  detail: (id: string) => [...adminRideDetailKeys.all, id] as const,
};

export function useAdminRideDetail(rideId: string) {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminRideDetailKeys.detail(rideId),
    queryFn: () => fetchRideDetail(rideId),
    enabled: !mockMode && !!session && !!rideId,
    refetchInterval,
  });
}
