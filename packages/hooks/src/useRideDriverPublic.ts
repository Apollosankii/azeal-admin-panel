import { useQuery } from "@tanstack/react-query";
import {
  getDriverDocumentSignedUrl,
  getRideDriverPublic,
  getSupabaseConfig,
  type RideDriverPublic,
} from "@ride-hailing/core";
import { rideKeys } from "./useRide";

export const rideDriverKeys = {
  public: (rideId: string) => [...rideKeys.detail(rideId), "driver-public"] as const,
};

export interface RideDriverPublicView extends RideDriverPublic {
  profile_photo_url: string | null;
}

export function useRideDriverPublic(rideId: string | null | undefined) {
  const supabaseReady = !!getSupabaseConfig();

  return useQuery({
    queryKey: rideDriverKeys.public(rideId ?? ""),
    queryFn: async (): Promise<RideDriverPublicView | null> => {
      const driver = await getRideDriverPublic(rideId!);
      if (!driver) return null;

      let profile_photo_url: string | null = null;
      if (driver.profile_photo_path) {
        try {
          profile_photo_url = await getDriverDocumentSignedUrl(
            driver.profile_photo_path
          );
        } catch {
          profile_photo_url = null;
        }
      }

      return { ...driver, profile_photo_url };
    },
    enabled: !!rideId && supabaseReady,
    staleTime: 60_000,
  });
}

export type { RideDriverPublic };
