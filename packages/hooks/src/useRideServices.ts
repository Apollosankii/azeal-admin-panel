import { useQuery } from "@tanstack/react-query";
import { listRideServices } from "@ride-hailing/core";

export const rideServiceKeys = {
  all: ["ride-services"] as const,
  list: (activeOnly?: boolean) =>
    [...rideServiceKeys.all, "list", activeOnly ?? "all"] as const,
};

export function useRideServices(options?: { activeOnly?: boolean }) {
  const activeOnly = options?.activeOnly ?? true;

  return useQuery({
    queryKey: rideServiceKeys.list(activeOnly),
    queryFn: () => listRideServices({ activeOnly }),
    staleTime: 60_000,
  });
}
