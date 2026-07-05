import type { Coordinates } from "../types";

/** Stable opaque map marker id from driver user id. */
export function stableDriverMarkerId(driverId: string): string {
  let hash = 0;
  for (let i = 0; i < driverId.length; i++) {
    hash = ((hash << 5) - hash + driverId.charCodeAt(i)) | 0;
  }
  return `drv-${Math.abs(hash).toString(36)}`;
}

export function roundDriverCoord(value: number, decimals = 4): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export const NEARBY_DRIVER_STALE_MS = 300_000;

export function isFreshDriverLocation(updatedAt: string | Date): boolean {
  const ts =
    updatedAt instanceof Date ? updatedAt.getTime() : new Date(updatedAt).getTime();
  return Date.now() - ts <= NEARBY_DRIVER_STALE_MS;
}

export function shouldEmitMapLocation(
  previous: Coordinates | null,
  next: Coordinates,
  minMoveM = 10
): boolean {
  if (!previous) return true;
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(next.lat - previous.lat);
  const dLng = toRad(next.lng - previous.lng);
  const lat1 = toRad(previous.lat);
  const lat2 = toRad(next.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const meters = 2 * R * Math.asin(Math.sqrt(h));
  return meters >= minMoveM;
}
