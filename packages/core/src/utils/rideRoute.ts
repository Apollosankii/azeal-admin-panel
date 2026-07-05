import type { Coordinates, RideStatus } from "../types";
import { distanceMeters } from "./coordinates";

export type RideRoutePhase = "finding" | "matched" | "approach" | "trip" | "done";

export const RIDE_ROUTE_REFETCH_MOVE_M = 75;
export const RIDE_ROUTE_REFETCH_MIN_MS = 25_000;
export const RIDE_ROUTE_OFF_ROUTE_M = 40;

export interface RouteEndpoints {
  origin: Coordinates;
  dest: Coordinates;
}

export interface RideRouteDisplay {
  remaining: Coordinates[];
  completed: Coordinates[];
  context: Coordinates[];
}

export interface MapRouteLineSpec {
  coordinates: Coordinates[];
  strokeWidth: number;
  opacity: number;
  role: "context" | "completed" | "remaining";
}

export function buildMapRouteLines(
  display: RideRouteDisplay
): MapRouteLineSpec[] {
  const lines: MapRouteLineSpec[] = [];

  if (display.context.length >= 2) {
    lines.push({
      coordinates: display.context,
      strokeWidth: 3,
      opacity: 0.35,
      role: "context",
    });
  }
  if (display.completed.length >= 2) {
    lines.push({
      coordinates: display.completed,
      strokeWidth: 4,
      opacity: 0.5,
      role: "completed",
    });
  }
  if (display.remaining.length >= 2) {
    lines.push({
      coordinates: display.remaining,
      strokeWidth: 4,
      opacity: 1,
      role: "remaining",
    });
  }

  return lines;
}

export function getRideRoutePhase(status: RideStatus | undefined): RideRoutePhase {
  switch (status) {
    case "requested":
      return "finding";
    case "matched":
      return "matched";
    case "accepted":
    case "arriving":
      return "approach";
    case "in_progress":
      return "trip";
    case "completed":
    case "cancelled":
      return "done";
    default:
      return "finding";
  }
}

export function getRouteEndpoints(
  phase: RideRoutePhase,
  driver: Coordinates | null | undefined,
  pickup: Coordinates | null | undefined,
  dropoff: Coordinates | null | undefined
): RouteEndpoints | null {
  if (!pickup) return null;

  if (phase === "trip" && dropoff) {
    return {
      origin: driver ?? pickup,
      dest: dropoff,
    };
  }

  if ((phase === "approach" || phase === "matched") && driver) {
    return {
      origin: driver,
      dest: pickup,
    };
  }

  return null;
}

export function shouldRefetchRoute(
  last: { origin: Coordinates; dest: Coordinates; at: number } | null,
  origin: Coordinates,
  dest: Coordinates,
  now = Date.now(),
  forceOffRoute = false
): boolean {
  if (forceOffRoute) return true;
  if (!last) return true;
  if (last.dest.lat !== dest.lat || last.dest.lng !== dest.lng) return true;
  if (distanceMeters(last.origin, origin) >= RIDE_ROUTE_REFETCH_MOVE_M) return true;
  return now - last.at >= RIDE_ROUTE_REFETCH_MIN_MS;
}

export function buildStraightLineFallback(
  origin: Coordinates,
  dest: Coordinates
): Coordinates[] {
  return [origin, dest];
}

interface SnapResult {
  point: Coordinates;
  segmentIndex: number;
  distanceM: number;
  t: number;
}

function projectPointOnSegment(
  point: Coordinates,
  a: Coordinates,
  b: Coordinates
): SnapResult {
  const dx = b.lng - a.lng;
  const dy = b.lat - a.lat;
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    return {
      point: a,
      segmentIndex: 0,
      distanceM: distanceMeters(point, a),
      t: 0,
    };
  }

  const t = Math.max(
    0,
    Math.min(
      1,
      ((point.lng - a.lng) * dx + (point.lat - a.lat) * dy) / lenSq
    )
  );

  const projected = {
    lat: a.lat + t * dy,
    lng: a.lng + t * dx,
  };

  return {
    point: projected,
    segmentIndex: 0,
    distanceM: distanceMeters(point, projected),
    t,
  };
}

/** Snap a GPS point to the nearest position on the polyline (segment projection). */
export function snapToPolyline(
  polyline: Coordinates[],
  point: Coordinates
): SnapResult {
  if (polyline.length === 0) {
    return { point, segmentIndex: 0, distanceM: 0, t: 0 };
  }
  if (polyline.length === 1) {
    return {
      point: polyline[0],
      segmentIndex: 0,
      distanceM: distanceMeters(point, polyline[0]),
      t: 0,
    };
  }

  let best: SnapResult = {
    point: polyline[0],
    segmentIndex: 0,
    distanceM: Infinity,
    t: 0,
  };

  for (let i = 0; i < polyline.length - 1; i += 1) {
    const snap = projectPointOnSegment(point, polyline[i], polyline[i + 1]);
    if (snap.distanceM < best.distanceM) {
      best = { ...snap, segmentIndex: i };
    }
  }

  return best;
}

export function isOffRoute(
  polyline: Coordinates[],
  driver: Coordinates,
  thresholdM = RIDE_ROUTE_OFF_ROUTE_M
): boolean {
  if (polyline.length < 2) return false;
  return snapToPolyline(polyline, driver).distanceM > thresholdM;
}

/** Bearing in degrees (0 = north, clockwise). */
export function bearingBetween(from: Coordinates, to: Coordinates): number {
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360;
}

export interface SplitPolylineResult {
  completed: Coordinates[];
  remaining: Coordinates[];
}

/** Split route into completed (behind driver) and remaining (ahead) using segment snap. */
export function splitPolylineAtDriver(
  polyline: Coordinates[],
  driver: Coordinates
): SplitPolylineResult {
  if (polyline.length < 2) {
    return { completed: [], remaining: polyline };
  }

  const snap = snapToPolyline(polyline, driver);
  const completed = polyline.slice(0, snap.segmentIndex + 1);
  if (completed.length === 0 || distanceMeters(completed[completed.length - 1], snap.point) > 1) {
    completed.push(snap.point);
  }

  const remainingFrom = snap.segmentIndex + 1;
  const tail = polyline.slice(remainingFrom);
  const remaining =
    tail.length >= 1
      ? [snap.point, ...tail]
      : [snap.point, polyline[polyline.length - 1]];

  if (remaining.length < 2) {
    return {
      completed,
      remaining: [driver, remaining[remaining.length - 1] ?? driver],
    };
  }

  return {
    completed,
    remaining: [driver, ...remaining.slice(1)],
  };
}

/** Keep only the portion of the route ahead of the driver's current position. */
export function trimPolylineAheadOf(
  polyline: Coordinates[],
  driver: Coordinates
): Coordinates[] {
  return splitPolylineAtDriver(polyline, driver).remaining;
}

export function buildRideRouteDisplay(
  routePolyline: Coordinates[],
  driver: Coordinates | null | undefined,
  contextPolyline: Coordinates[] = []
): RideRouteDisplay {
  if (!driver || routePolyline.length < 2) {
    return {
      remaining: routePolyline,
      completed: [],
      context: contextPolyline,
    };
  }

  const { completed, remaining } = splitPolylineAtDriver(routePolyline, driver);
  return {
    remaining: remaining.length >= 2 ? remaining : routePolyline,
    completed: completed.length >= 2 ? completed : [],
    context: contextPolyline,
  };
}
