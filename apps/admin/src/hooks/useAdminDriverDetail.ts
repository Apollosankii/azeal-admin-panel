import { useQuery } from "@tanstack/react-query";
import { fetchDriverDetail, fetchDriverRides } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";

export const adminDriverDetailKeys = {
  all: ["admin-driver-detail"] as const,
  detail: (id: string) => [...adminDriverDetailKeys.all, id] as const,
  rides: (id: string) => [...adminDriverDetailKeys.all, id, "rides"] as const,
};

export function useAdminDriverDetail(driverId: string) {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();

  return useQuery({
    queryKey: adminDriverDetailKeys.detail(driverId),
    queryFn: () => fetchDriverDetail(driverId),
    enabled: !mockMode && !!session && !!driverId,
  });
}

export function useAdminDriverRides(driverId: string) {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();

  return useQuery({
    queryKey: adminDriverDetailKeys.rides(driverId),
    queryFn: () => fetchDriverRides(driverId),
    enabled: !mockMode && !!session && !!driverId,
  });
}
