import { useQuery } from "@tanstack/react-query";
import { fetchPendingDrivers } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";

export const adminPendingDriverKeys = {
  all: ["admin-pending-drivers"] as const,
  list: () => [...adminPendingDriverKeys.all, "list"] as const,
};

export function useAdminPendingDrivers() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();

  return useQuery({
    queryKey: adminPendingDriverKeys.list(),
    queryFn: fetchPendingDrivers,
    enabled: !mockMode && !!session,
  });
}
