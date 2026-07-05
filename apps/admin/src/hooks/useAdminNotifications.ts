import { useQuery } from "@tanstack/react-query";
import { fetchNotifications } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminNotificationsKeys = {
  all: ["admin-notifications"] as const,
  list: () => [...adminNotificationsKeys.all, "list"] as const,
};

export function useAdminNotifications() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminNotificationsKeys.list(),
    queryFn: fetchNotifications,
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}
