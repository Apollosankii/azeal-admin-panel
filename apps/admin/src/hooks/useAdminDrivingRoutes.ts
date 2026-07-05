import { useEffect, useMemo, useState } from "react";
import type { Coordinates } from "@ride-hailing/core";

export interface AdminDirectionsRequest {
  id: string;
  pickup: Coordinates;
  dropoff: Coordinates;
  waypoints?: Coordinates[];
}

function fetchGoogleDirectionsPath(
  request: AdminDirectionsRequest
): Promise<google.maps.LatLngLiteral[]> {
  return new Promise((resolve) => {
    const maps = typeof google !== "undefined" ? google.maps : undefined;
    if (!maps?.DirectionsService) {
      resolve([]);
      return;
    }

    const service = new maps.DirectionsService();
    service.route(
      {
        origin: request.pickup,
        destination: request.dropoff,
        waypoints: request.waypoints
          ?.filter(
            (wp) =>
              Number.isFinite(wp.lat) &&
              Number.isFinite(wp.lng) &&
              !(wp.lat === 0 && wp.lng === 0)
          )
          .map((wp) => ({
            location: { lat: wp.lat, lng: wp.lng },
            stopover: true,
          })),
        travelMode: maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status !== maps.DirectionsStatus.OK || !result?.routes[0]) {
          resolve([]);
          return;
        }

        const path = result.routes[0].overview_path.map((point) => ({
          lat: point.lat(),
          lng: point.lng(),
        }));
        resolve(path.length >= 2 ? path : []);
      }
    );
  });
}

export function useAdminDrivingRoutes(
  requests: AdminDirectionsRequest[],
  enabled: boolean,
  mapsReady: boolean
): google.maps.LatLngLiteral[][] {
  const requestsKey = useMemo(() => {
    return requests
      .map(({ id, pickup, dropoff, waypoints = [] }) => {
        const wp = waypoints
          .map((point) => `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`)
          .join(";");
        return `${id}:${pickup.lat.toFixed(5)},${pickup.lng.toFixed(5)}-${dropoff.lat.toFixed(5)},${dropoff.lng.toFixed(5)}:${wp}`;
      })
      .join("|");
  }, [requests]);

  const [routes, setRoutes] = useState<google.maps.LatLngLiteral[][]>([]);

  useEffect(() => {
    if (!enabled || !mapsReady || requests.length === 0) {
      setRoutes([]);
      return;
    }

    let cancelled = false;

    void (async () => {
      const resolved = await Promise.all(
        requests.map((request) => fetchGoogleDirectionsPath(request))
      );

      if (!cancelled) {
        setRoutes(resolved.filter((path) => path.length >= 2));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, mapsReady, requestsKey, requests.length]);

  return routes;
}
