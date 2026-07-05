import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchFareConfig, saveFareConfig } from "@/lib/api";
import type { AdminFareConfigView } from "@/lib/api";
import { useMockMode } from "./useDataSource";
import { useAdminSession } from "./useAdminAuth";

export const adminSettingsKeys = {
  all: ["admin-settings"] as const,
  fare: () => [...adminSettingsKeys.all, "fare"] as const,
};

export function useAdminFareConfig() {
  const mockMode = useMockMode();
  const { data: session } = useAdminSession();

  return useQuery({
    queryKey: adminSettingsKeys.fare(),
    queryFn: fetchFareConfig,
    enabled: !mockMode && !!session,
  });
}

export function useAdminUpdateFareConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: AdminFareConfigView) => saveFareConfig(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminSettingsKeys.all });
      queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
    },
  });
}
