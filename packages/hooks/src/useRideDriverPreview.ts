import { useQuery } from "@tanstack/react-query";
import {
  getRideDriverPreview,
  getSupabaseConfig,
  type RideDriverPreview,
} from "@ride-hailing/core";
import { rideKeys } from "./useRide";

export const rideDriverPreviewKeys = {
  preview: (rideId: string) => [...rideKeys.detail(rideId), "driver-preview"] as const,
};

export function useRideDriverPreview(rideId: string | null | undefined) {
  const supabaseReady = !!getSupabaseConfig();

  return useQuery({
    queryKey: rideDriverPreviewKeys.preview(rideId ?? ""),
    queryFn: () => getRideDriverPreview(rideId!),
    enabled: !!rideId && supabaseReady,
    staleTime: 60_000,
  });
}

export type { RideDriverPreview };
