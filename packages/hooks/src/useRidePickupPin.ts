import { useQuery } from "@tanstack/react-query";
import { getRidePickupPinForRider, getSupabaseConfig } from "@ride-hailing/core";

export function useRidePickupPin(
  rideId: string | null | undefined,
  enabled: boolean
) {
  return useQuery({
    queryKey: ["ride-pickup-pin", rideId] as const,
    queryFn: () => getRidePickupPinForRider(rideId!),
    enabled: !!rideId && enabled && !!getSupabaseConfig(),
    refetchInterval: enabled ? 5_000 : false,
  });
}
