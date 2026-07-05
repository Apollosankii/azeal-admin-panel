import { useQuery } from "@tanstack/react-query";
import { checkApiConnection } from "@/lib/api/auth";
import { isApiConfigured } from "@/lib/api/config";
import { useAdminSession } from "./useAdminAuth";

export const adminSystemKeys = {
  all: ["admin-system"] as const,
  connection: () => [...adminSystemKeys.all, "connection"] as const,
};

export function useApiConnectionStatus() {
  const apiMode = isApiConfigured();
  const { data: session } = useAdminSession();

  return useQuery({
    queryKey: adminSystemKeys.connection(),
    queryFn: checkApiConnection,
    enabled: apiMode && !!session,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}
