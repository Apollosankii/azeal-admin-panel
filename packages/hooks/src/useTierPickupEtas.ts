import { useQuery } from "@tanstack/react-query";
import {
  callTierPickupEtas,
  getSupabaseConfig,
  type Coordinates,
  type TierPickupEta,
} from "@ride-hailing/core";

export const tierPickupEtaKeys = {
  forPickup: (pickup: Coordinates) =>
    ["tier-pickup-etas", pickup.lat, pickup.lng] as const,
};

export function useTierPickupEtas(
  pickup: Coordinates | null | undefined,
  options?: { enabled?: boolean; radiusM?: number }
) {
  const supabaseReady = !!getSupabaseConfig();
  const enabled = (options?.enabled ?? true) && !!pickup && supabaseReady;

  return useQuery({
    queryKey: tierPickupEtaKeys.forPickup(pickup ?? { lat: 0, lng: 0 }),
    queryFn: async () => {
      const response = await callTierPickupEtas(pickup!, {
        radiusM: options?.radiusM,
      });
      if (!response) throw new Error("Failed to load pickup ETAs");
      return response.etas;
    },
    enabled,
    staleTime: 30_000,
  });
}

export type { TierPickupEta };
