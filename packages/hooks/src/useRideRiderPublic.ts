import { useQuery } from "@tanstack/react-query";
import {
  getRideRiderPublic,
  getSupabaseConfig,
  isRideRiderPublicStatus,
  type RideStatus,
} from "@ride-hailing/core";
import { rideKeys } from "./useRide";

export const rideRiderKeys = {
  public: (rideId: string) => [...rideKeys.detail(rideId), "rider-public"] as const,
};

export function useRideRiderPublic(
  rideId: string | null | undefined,
  rideStatus?: RideStatus | string | null
) {
  const supabaseReady = !!getSupabaseConfig();
  const statusAllowed = rideStatus == null || isRideRiderPublicStatus(rideStatus);

  return useQuery({
    queryKey: rideRiderKeys.public(rideId ?? ""),
    queryFn: () => getRideRiderPublic(rideId!),
    enabled: !!rideId && supabaseReady && statusAllowed,
    staleTime: 60_000,
  });
}

export type { RideRiderPublic } from "@ride-hailing/core";
