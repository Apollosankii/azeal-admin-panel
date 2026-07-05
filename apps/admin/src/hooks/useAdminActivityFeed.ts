import { useQuery } from "@tanstack/react-query";
import { fetchActivityFeed } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminActivityKeys = {
  all: ["admin-activity"] as const,
  feed: () => [...adminActivityKeys.all, "feed"] as const,
};

export function useAdminActivityFeed() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminActivityKeys.feed(),
    queryFn: fetchActivityFeed,
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}
