import { useQuery } from "@tanstack/react-query";
import { fetchComplianceExpiring } from "@/lib/api";

export const adminComplianceKeys = {
  all: ["admin-compliance"] as const,
  expiring: () => [...adminComplianceKeys.all, "expiring"] as const,
};

export function useAdminComplianceExpiring() {
  return useQuery({
    queryKey: adminComplianceKeys.expiring(),
    queryFn: fetchComplianceExpiring,
  });
}
