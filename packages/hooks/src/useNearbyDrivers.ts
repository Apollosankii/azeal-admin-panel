import { useCallback, useEffect, useRef, useState } from "react";
import {
  callNearbyDrivers,
  distanceMeters,
  DRIVER_MATCH_RADIUS_METERS,
  getSupabaseConfig,
  isFreshDriverLocation,
  listNearbyMapDrivers,
  MAP_DRIVER_MAX_AGE_SEC,
  roundDriverCoord,
  stableDriverMarkerId,
  type Coordinates,
  type NearbyDriverMarker,
} from "@ride-hailing/core";
import { retainRealtimeChannel } from "./realtimeSubscribers";

export const nearbyDriverKeys = {
  all: ["nearby-drivers"] as const,
};

export interface UseNearbyDriversOptions {
  serviceTier?: string | null;
  radiusM?: number;
  maxAgeSec?: number;
  enabled?: boolean;
}

interface DriverLocationRow {
  driver_id: string;
  lat: number;
  lng: number;
  heading?: number | null;
  updated_at?: string;
}

function toMarker(row: DriverLocationRow): NearbyDriverMarker {
  return {
    id: stableDriverMarkerId(row.driver_id),
    driver_id: row.driver_id,
    lat: roundDriverCoord(Number(row.lat)),
    lng: roundDriverCoord(Number(row.lng)),
    heading:
      row.heading != null && Number.isFinite(Number(row.heading))
        ? Number(row.heading)
        : null,
  };
}

function withinRadius(
  marker: Pick<NearbyDriverMarker, "lat" | "lng">,
  center: Coordinates,
  radiusM: number
): boolean {
  return distanceMeters(marker, center) <= radiusM;
}

export function useNearbyDrivers(
  center: Coordinates | null | undefined,
  options?: UseNearbyDriversOptions
) {
  const supabaseReady = !!getSupabaseConfig();
  const enabled = (options?.enabled ?? true) && !!center && supabaseReady;
  const radiusM = options?.radiusM ?? DRIVER_MATCH_RADIUS_METERS;
  const maxAgeSec = options?.maxAgeSec ?? MAP_DRIVER_MAX_AGE_SEC;
  const serviceTier = options?.serviceTier ?? null;

  const [drivers, setDrivers] = useState<NearbyDriverMarker[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const centerRef = useRef(center);
  centerRef.current = center;

  const eligibleDriverIdsRef = useRef<Set<string>>(new Set());
  const knownOfflineRef = useRef<Set<string>>(new Set());
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const applyEligibleMarkers = useCallback((markers: NearbyDriverMarker[]) => {
    eligibleDriverIdsRef.current = new Set(markers.map((m) => m.driver_id));
    setDrivers(markers);
  }, []);

  const refreshEligible = useCallback(async () => {
    const currentCenter = centerRef.current;
    if (!currentCenter || !getSupabaseConfig()) return;

    setIsLoading(true);
    try {
      let markers: NearbyDriverMarker[] = [];
      try {
        const response = await callNearbyDrivers(currentCenter, {
          radiusM: radiusM,
          maxAgeSec: maxAgeSec,
          serviceTier,
        });
        markers = response?.drivers ?? [];
      } catch {
        markers = await listNearbyMapDrivers(currentCenter, {
          radiusM,
          maxAgeSec,
          serviceTier,
        });
      }
      applyEligibleMarkers(markers);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Nearby drivers failed"));
    } finally {
      setIsLoading(false);
    }
  }, [applyEligibleMarkers, radiusM, maxAgeSec, serviceTier]);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimerRef.current) return;
    refreshTimerRef.current = setTimeout(() => {
      refreshTimerRef.current = null;
      void refreshEligible();
    }, 1500);
  }, [refreshEligible]);

  const upsertRealtimeMarker = useCallback(
    (row: DriverLocationRow) => {
      const currentCenter = centerRef.current;
      if (!currentCenter) return;
      if (row.updated_at && !isFreshDriverLocation(row.updated_at)) return;

      // Never add markers for known-offline drivers (race between location heartbeat
      // and driver_profiles update — the profiles channel handles removal/add-back).
      if (knownOfflineRef.current.has(row.driver_id)) return;

      const marker = toMarker(row);
      if (!withinRadius(marker, currentCenter, radiusM)) return;

      if (!eligibleDriverIdsRef.current.has(row.driver_id)) {
        eligibleDriverIdsRef.current.add(row.driver_id);
        scheduleRefresh();
      }

      setDrivers((prev) => {
        const index = prev.findIndex((d) => d.driver_id === row.driver_id);
        if (index === -1) return [...prev, marker];
        const next = [...prev];
        next[index] = marker;
        return next;
      });
    },
    [radiusM, scheduleRefresh]
  );

  const removeDriver = useCallback((driverId: string) => {
    eligibleDriverIdsRef.current.delete(driverId);
    knownOfflineRef.current.add(driverId);
    setDrivers((prev) => prev.filter((d) => d.driver_id !== driverId));
  }, []);

  useEffect(() => {
    if (!enabled) {
      setDrivers([]);
      eligibleDriverIdsRef.current.clear();
      return;
    }

    void refreshEligible();
  }, [
    enabled,
    center?.lat,
    center?.lng,
    options?.serviceTier,
    radiusM,
    maxAgeSec,
    refreshEligible,
  ]);

  useEffect(() => {
    if (!enabled) return;

    const release = retainRealtimeChannel("nearby-driver-locations", (client) =>
      client
        .channel("nearby-driver-locations")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "driver_locations",
          },
          (payload) => {
            if (payload.eventType === "DELETE") {
              const oldRow = payload.old as { driver_id?: string };
              if (oldRow.driver_id) removeDriver(oldRow.driver_id);
              return;
            }

            const row = payload.new as DriverLocationRow;
            if (!row?.driver_id) return;
            upsertRealtimeMarker(row);
          }
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "driver_profiles",
          },
          (payload) => {
            const row = payload.new as {
              user_id?: string;
              is_online?: boolean;
              status?: string;
            };
            if (!row.user_id) return;
            if (row.is_online === false || row.status !== "approved") {
              removeDriver(row.user_id);
              return;
            }
            if (row.is_online === true && row.status === "approved") {
              knownOfflineRef.current.delete(row.user_id);
              scheduleRefresh();
            }
          }
        )
    );

    return release;
  }, [
    enabled,
    removeDriver,
    scheduleRefresh,
    upsertRealtimeMarker,
  ]);

  useEffect(
    () => () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    },
    []
  );

  return {
    data: drivers,
    isLoading,
    error,
    refetch: refreshEligible,
  };
}

export type { NearbyDriverMarker };
