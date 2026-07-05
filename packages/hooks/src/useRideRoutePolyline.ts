import { useEffect, useMemo, useRef, useState } from "react";
import type { Coordinates, DrivingRouteResult, NextManeuver, RideStatus } from "@ride-hailing/core";
import {
  buildRideRouteDisplay,
  buildStraightLineFallback,
  getNextManeuver,
  getRideRoutePhase,
  getRouteEndpoints,
  isOffRoute,
  shouldRefetchRoute,
  type RideRouteDisplay,
  type RideRoutePhase,
} from "@ride-hailing/core";

export type DirectionsResult = DrivingRouteResult;

export interface UseRideRoutePolylineOptions {
  status: RideStatus | undefined;
  driverLocation: Coordinates | null;
  pickup: Coordinates | null;
  dropoff: Coordinates | null;
  contextPolyline?: Coordinates[];
  fetchDirections: (
    origin: Coordinates,
    dest: Coordinates
  ) => Promise<DirectionsResult>;
}

export interface UseRideRoutePolylineResult {
  phase: RideRoutePhase;
  display: RideRouteDisplay;
  polyline: Coordinates[];
  etaMinutes: number | null;
  distanceM: number | null;
  nextManeuver: NextManeuver | null;
  isLoading: boolean;
}

const EMPTY_CONTEXT_POLYLINE: Coordinates[] = [];

export function useRideRoutePolyline({
  status,
  driverLocation,
  pickup,
  dropoff,
  contextPolyline = EMPTY_CONTEXT_POLYLINE,
  fetchDirections,
}: UseRideRoutePolylineOptions): UseRideRoutePolylineResult {
  const phase = getRideRoutePhase(status);
  const [route, setRoute] = useState<DirectionsResult | null>(null);
  const routeRef = useRef<DirectionsResult | null>(null);
  routeRef.current = route;
  const lastFetchRef = useRef<{
    origin: Coordinates;
    dest: Coordinates;
    at: number;
  } | null>(null);
  // Generation token: only the latest started fetch may commit. Do NOT cancel
  // in-flight work on effect cleanup — GPS ticks often re-run this effect with
  // shouldFetch=false, which previously aborted the only request and left the
  // straight-line fallback stuck on screen.
  const fetchGenRef = useRef(0);

  const endpoints = useMemo(
    () => getRouteEndpoints(phase, driverLocation, pickup, dropoff),
    [
      phase,
      driverLocation?.lat,
      driverLocation?.lng,
      pickup?.lat,
      pickup?.lng,
      dropoff?.lat,
      dropoff?.lng,
    ]
  );

  useEffect(() => {
    if (!endpoints) {
      fetchGenRef.current += 1;
      lastFetchRef.current = null;
      setRoute((prev) => (prev == null ? prev : null));
      return;
    }

    const { origin, dest } = endpoints;
    const currentRoute = routeRef.current;
    const forceOffRoute =
      !!driverLocation &&
      !!currentRoute?.polyline &&
      currentRoute.polyline.length >= 2 &&
      isOffRoute(currentRoute.polyline, driverLocation);

    const shouldFetch = shouldRefetchRoute(
      lastFetchRef.current,
      origin,
      dest,
      Date.now(),
      forceOffRoute
    );

    if (!shouldFetch) return;

    const gen = ++fetchGenRef.current;
    lastFetchRef.current = { origin, dest, at: Date.now() };

    void fetchDirections(origin, dest)
      .then((result) => {
        if (gen !== fetchGenRef.current) return;
        setRoute(result);
      })
      .catch(() => {
        // Keep prior route if any; activePolyline falls back to straight line only when empty.
      });
  }, [endpoints, driverLocation?.lat, driverLocation?.lng, fetchDirections]);

  const fallbackLine = useMemo(() => {
    if (!endpoints) return [];
    return buildStraightLineFallback(endpoints.origin, endpoints.dest);
  }, [endpoints]);

  const activePolyline = useMemo(() => {
    if (route?.polyline && route.polyline.length >= 2) return route.polyline;
    if (fallbackLine.length >= 2) return fallbackLine;
    return [];
  }, [route, fallbackLine]);

  const display = useMemo(
    () =>
      buildRideRouteDisplay(activePolyline, driverLocation, contextPolyline),
    [activePolyline, driverLocation, contextPolyline]
  );

  const nextManeuver = useMemo(
    () => getNextManeuver(route?.steps ?? [], driverLocation),
    [route?.steps, driverLocation?.lat, driverLocation?.lng]
  );

  const etaMinutes =
    route?.durationInTrafficMin ?? route?.durationMin ?? null;

  return {
    phase,
    display,
    polyline: display.remaining,
    etaMinutes,
    distanceM: route?.distanceM ?? null,
    nextManeuver,
    isLoading: !!endpoints && !route,
  };
}
