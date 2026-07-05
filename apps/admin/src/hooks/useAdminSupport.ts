import { useQuery } from "@tanstack/react-query";
import { fetchSupportTickets } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminSupportKeys = {
  all: ["admin-support"] as const,
  list: () => [...adminSupportKeys.all, "list"] as const,
};

export function useAdminSupportTickets() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminSupportKeys.list(),
    queryFn: fetchSupportTickets,
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}
