import { useQuery } from "@tanstack/react-query";
import { fetchRiders } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";

export const adminRiderKeys = {
  all: ["admin-riders"] as const,
  list: () => [...adminRiderKeys.all, "list"] as const,
};

export function useAdminRiders() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();

  return useQuery({
    queryKey: adminRiderKeys.list(),
    queryFn: fetchRiders,
    enabled: !mockMode && !!session,
  });
}
