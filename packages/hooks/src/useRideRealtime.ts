import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getDriverLocation,
  getSupabaseConfig,
  STALE_DRIVER_LOCATION_MS,
  type Coordinates,
  type DriverLocation,
  type Ride,
} from "@ride-hailing/core";
import { rideKeys, useRide } from "./useRide";
import { retainRealtimeChannel, useRealtimeStatus } from "./realtimeSubscribers";
export interface UseRideRealtimeResult {
  ride: Ride | null | undefined;
  isLoading: boolean;
  driverLocation: Coordinates | null;
  driverHeading: number | null;
  driverLocationUpdatedAt: string | null;
  isDriverLocationStale: boolean;
  isConnected: boolean;
}

function isLocationStale(updatedAt: string | null): boolean {
  if (!updatedAt) return false;
  return Date.now() - new Date(updatedAt).getTime() > STALE_DRIVER_LOCATION_MS;
}

/** Realtime payloads may include columns omitted from REST selects (e.g. pickup_pin). */
function sanitizeRidePayload(row: Record<string, unknown>): Ride {
  const { pickup_pin: _pin, ...rest } = row;
  return rest as unknown as Ride;
}

export interface UseRideRealtimeOptions {
  refetchOnMount?: boolean | "always";
}

export function useRideRealtime(
  rideId: string | null | undefined,
  options?: UseRideRealtimeOptions
): UseRideRealtimeResult {
  const queryClient = useQueryClient();
  const [driverLocation, setDriverLocation] = useState<Coordinates | null>(null);
  const [driverHeading, setDriverHeading] = useState<number | null>(null);
  const [driverLocationUpdatedAt, setDriverLocationUpdatedAt] = useState<string | null>(
    null
  );
  const { isConnected } = useRealtimeStatus();

  const { data: ride, isLoading } = useRide(rideId, {
    refetchInterval: false,
    refetchOnMount: options?.refetchOnMount,
  });
  const applyDriverLocation = (loc: DriverLocation | null) => {
    if (!loc) {
      setDriverLocation((prev) => (prev == null ? prev : null));
      setDriverHeading((prev) => (prev == null ? prev : null));
      setDriverLocationUpdatedAt((prev) => (prev == null ? prev : null));
      return;
    }
    setDriverLocation((prev) =>
      prev?.lat === loc.lat && prev?.lng === loc.lng
        ? prev
        : { lat: loc.lat, lng: loc.lng }
    );
    setDriverHeading((prev) => {
      const next = loc.heading ?? null;
      return prev === next ? prev : next;
    });
    setDriverLocationUpdatedAt((prev) =>
      prev === loc.updated_at ? prev : loc.updated_at
    );
  };

  useEffect(() => {    if (!rideId || !getSupabaseConfig()) return;

    const release = retainRealtimeChannel(`ride:${rideId}`, (client) =>
      client
        .channel(`ride:${rideId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "rides",
            filter: `id=eq.${rideId}`,
          },
          (payload) => {
            const updated = sanitizeRidePayload(
              payload.new as Record<string, unknown>
            );
            queryClient.setQueryData<Ride>(rideKeys.detail(rideId), (current) => {
              if (!current) return updated;
              if (current.status === "completed" && updated.status !== "completed") {
                return { ...current, ...updated, status: "completed" };
              }
              return { ...current, ...updated };
            });
          }
        )
    );

    return release;
  }, [rideId, queryClient]);

  useEffect(() => {
    const driverId = ride?.driver_id;
    if (!driverId) {
      applyDriverLocation(null);
      return;
    }

    void getDriverLocation(driverId)
      .then(applyDriverLocation)
      .catch(() => {});

    if (!getSupabaseConfig()) return;

    const release = retainRealtimeChannel(`driver-loc:${driverId}`, (client) =>
      client
        .channel(`driver-loc:${driverId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "driver_locations",
            filter: `driver_id=eq.${driverId}`,
          },
          (payload) => {
            const loc = payload.new as DriverLocation;
            applyDriverLocation(loc);
          }
        )
    );

    return release;
  }, [ride?.driver_id]);

  const isDriverLocationStale =
    !!ride?.driver_id &&
    ["matched", "accepted", "arriving", "in_progress"].includes(ride.status) &&
    isLocationStale(driverLocationUpdatedAt);

  return {
    ride,
    isLoading,
    driverLocation,
    driverHeading,
    driverLocationUpdatedAt,
    isDriverLocationStale,
    isConnected,
  };
}

/** Invalidate driver ride list when any ride row changes for that driver. */
export function useDriverRidesRealtime(driverId: string | null | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!driverId || !getSupabaseConfig()) return;

    const invalidateDriverRides = () => {
      queryClient.invalidateQueries({ queryKey: rideKeys.byDriver(driverId) });
      queryClient.invalidateQueries({
        queryKey: [...rideKeys.byDriver(driverId), "active"] as const,
      });
      queryClient.invalidateQueries({
        queryKey: [...rideKeys.byDriver(driverId), "matched"] as const,
      });
    };

    const release = retainRealtimeChannel(`driver-rides:${driverId}`, (client) =>
      client
        .channel(`driver-rides:${driverId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "rides",
            filter: `driver_id=eq.${driverId}`,
          },
          invalidateDriverRides
        )
    );

    invalidateDriverRides();

    return release;
  }, [driverId, queryClient]);
}

/** Invalidate rider ride list when any ride row changes for that rider. */
export function useRiderRidesRealtime(riderId: string | null | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!riderId || !getSupabaseConfig()) return;

    const invalidateRiderRides = () => {
      queryClient.invalidateQueries({ queryKey: rideKeys.byRider(riderId) });
      queryClient.invalidateQueries({
        queryKey: [...rideKeys.byRider(riderId), "active"] as const,
      });
    };

    return retainRealtimeChannel(`rider-rides:${riderId}`, (client) =>
      client
        .channel(`rider-rides:${riderId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "rides",
            filter: `rider_id=eq.${riderId}`,
          },
          invalidateRiderRides
        )
    );
  }, [riderId, queryClient]);
}
