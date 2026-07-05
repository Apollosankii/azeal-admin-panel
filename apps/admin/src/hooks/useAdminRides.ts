import { useQuery } from "@tanstack/react-query";
import type { RideStatus } from "@ride-hailing/core";
import { fetchRides } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminRideKeys = {
  all: ["admin-rides"] as const,
  list: (status?: RideStatus) => [...adminRideKeys.all, "list", status ?? "all"] as const,
};

export function useAdminRides(status?: RideStatus) {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminRideKeys.list(status),
    queryFn: () => fetchRides(status ? { status } : undefined),
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}
