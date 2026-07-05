import { useQuery } from "@tanstack/react-query";
import { fetchSafetyIncidents } from "@/lib/api";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminSafetyKeys = {
  all: ["admin-safety"] as const,
  incidents: () => [...adminSafetyKeys.all, "incidents"] as const,
};

export function useAdminSafetyIncidents() {
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminSafetyKeys.incidents(),
    queryFn: fetchSafetyIncidents,
    refetchInterval,
  });
}
