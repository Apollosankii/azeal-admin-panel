import { useQuery } from "@tanstack/react-query";
import { fetchDriverApplications } from "@/lib/api";

export const adminApplicationsKeys = {
  all: ["admin-applications"] as const,
  list: () => [...adminApplicationsKeys.all, "list"] as const,
};

export function useAdminDriverApplications() {
  return useQuery({
    queryKey: adminApplicationsKeys.list(),
    queryFn: fetchDriverApplications,
  });
}
