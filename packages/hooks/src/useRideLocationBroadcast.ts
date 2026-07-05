import { useEffect, useRef } from "react";
import * as Location from "expo-location";
import { upsertRideLocation } from "@ride-hailing/core";

export const RIDE_LOCATION_BROADCAST_STATUSES = new Set([
  "accepted",
  "arriving",
  "in_progress",
]);
const UPDATE_INTERVAL_MS = 15_000;

/**
 * Broadcast rider location to ride_locations during active trips.
 * Privacy-scoped: only runs post-match (accepted / arriving / in_progress).
 */
export function useRideLocationBroadcast(
  enabled: boolean,
  rideId: string | null | undefined,
  riderId: string | null | undefined,
  rideStatus: string | null | undefined
) {
  const lastPublishRef = useRef<number>(0);

  useEffect(() => {
    if (
      !enabled ||
      !rideId ||
      !riderId ||
      !rideStatus ||
      !RIDE_LOCATION_BROADCAST_STATUSES.has(rideStatus)
    ) {
      return;
    }

    let mounted = true;
    let timer: ReturnType<typeof setInterval> | null = null;

    const publish = async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.status !== "granted") return;

        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!mounted) return;

        const now = Date.now();
        if (now - lastPublishRef.current < UPDATE_INTERVAL_MS - 1000) return;
        lastPublishRef.current = now;

        await upsertRideLocation(rideId, riderId, {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      } catch {
        // Non-fatal: location may be unavailable briefly.
      }
    };

    void publish();
    timer = setInterval(() => void publish(), UPDATE_INTERVAL_MS);

    return () => {
      mounted = false;
      if (timer) clearInterval(timer);
    };
  }, [enabled, rideId, riderId, rideStatus]);
}
