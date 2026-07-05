import { useQuery } from "@tanstack/react-query";
import { fetchPromotions } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminPromotionKeys = {
  all: ["admin-promotions"] as const,
  list: () => [...adminPromotionKeys.all, "list"] as const,
};

export function useAdminPromotions() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminPromotionKeys.list(),
    queryFn: fetchPromotions,
    enabled: !mockMode && !!session,
    refetchInterval,
  });
}
