import { useQuery } from "@tanstack/react-query";
import { fetchAuditLog } from "@/lib/api";

export const adminAuditKeys = {
  all: ["admin-audit"] as const,
  list: (limit: number, offset: number) => [...adminAuditKeys.all, limit, offset] as const,
};

export function useAdminAuditLog(limit = 100, offset = 0) {
  return useQuery({
    queryKey: adminAuditKeys.list(limit, offset),
    queryFn: () => fetchAuditLog(limit, offset),
  });
}
