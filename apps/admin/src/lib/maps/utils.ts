import type { AdminMapMarker } from "@/lib/api";
import type { Coordinates } from "@ride-hailing/core";

export interface RideRoutePair {
  rideId: string;
  pickup: Coordinates;
  dropoff: Coordinates;
}

export function rideRoutePairs(markers: AdminMapMarker[]): RideRoutePair[] {
  const pickups = new Map<string, Coordinates>();

  for (const marker of markers) {
    if (marker.id.startsWith("pickup-")) {
      pickups.set(marker.id.slice("pickup-".length), {
        lat: marker.lat,
        lng: marker.lng,
      });
    }
  }

  const pairs: RideRoutePair[] = [];
  for (const marker of markers) {
    if (!marker.id.startsWith("dropoff-")) continue;
    const rideId = marker.id.slice("dropoff-".length);
    const pickup = pickups.get(rideId);
    if (!pickup) continue;
    pairs.push({
      rideId,
      pickup,
      dropoff: { lat: marker.lat, lng: marker.lng },
    });
  }

  return pairs;
}

export function rideRoutePolylines(
  markers: AdminMapMarker[]
): google.maps.LatLngLiteral[][] {
  return rideRoutePairs(markers).map(({ pickup, dropoff }) => [
    { lat: pickup.lat, lng: pickup.lng },
    { lat: dropoff.lat, lng: dropoff.lng },
  ]);
}

/** Build a single route line from ordered coordinates (pickup → waypoints → dropoff). */
export function routePolylineFromPoints(
  points: Array<{ lat: number; lng: number }>
): google.maps.LatLngLiteral[] {
  return points.filter(
    (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && !(p.lat === 0 && p.lng === 0)
  );
}

export function validMarkers(markers: AdminMapMarker[]): AdminMapMarker[] {
  const normalized: AdminMapMarker[] = [];
  for (const marker of markers) {
    const lat = Number(marker.lat);
    const lng = Number(marker.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (lat === 0 && lng === 0) continue;
    normalized.push({ ...marker, lat, lng });
  }
  return normalized;
}
