import { useQuery } from "@tanstack/react-query";
import { fetchDispatchQueue } from "@/lib/api";
import { useLiveRefetchInterval } from "./useLiveRefetchInterval";

export const adminDispatchKeys = {
  all: ["admin-dispatch"] as const,
  queue: () => [...adminDispatchKeys.all, "queue"] as const,
};

export function useAdminDispatchQueue() {
  const refetchInterval = useLiveRefetchInterval();

  return useQuery({
    queryKey: adminDispatchKeys.queue(),
    queryFn: fetchDispatchQueue,
    refetchInterval,
  });
}
