import { useQuery } from "@tanstack/react-query";
import { fetchDriverEfficiency, fetchCustomerGrowth } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminReportsKeys = {
  all: ["admin-reports"] as const,
  driverEfficiency: () => [...adminReportsKeys.all, "driver-efficiency"] as const,
  customerGrowth: () => [...adminReportsKeys.all, "customer-growth"] as const,
};

export function useDriverEfficiency() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminReportsKeys.driverEfficiency(),
    queryFn: fetchDriverEfficiency,
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}

export function useCustomerGrowth() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminReportsKeys.customerGrowth(),
    queryFn: fetchCustomerGrowth,
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}
