import { useQuery } from "@tanstack/react-query";
import { fetchRiderDetail, fetchRiderRides } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";

export const adminRiderDetailKeys = {
  all: ["admin-rider-detail"] as const,
  detail: (id: string) => [...adminRiderDetailKeys.all, id] as const,
  rides: (id: string) => [...adminRiderDetailKeys.all, id, "rides"] as const,
};

export function useAdminRiderDetail(riderId: string) {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();

  return useQuery({
    queryKey: adminRiderDetailKeys.detail(riderId),
    queryFn: () => fetchRiderDetail(riderId),
    enabled: !mockMode && !!session && !!riderId,
  });
}

export function useAdminRiderRides(riderId: string) {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();

  return useQuery({
    queryKey: adminRiderDetailKeys.rides(riderId),
    queryFn: () => fetchRiderRides(riderId),
    enabled: !mockMode && !!session && !!riderId,
  });
}
