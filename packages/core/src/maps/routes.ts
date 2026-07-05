import type { Coordinates } from "../types";
import { distanceMeters } from "../utils/coordinates";
import { decodePolyline, mergePolylines } from "./polyline";

export interface RouteStep {
  instruction: string;
  distanceM: number;
  maneuver: string | null;
  end: Coordinates;
}

export interface DrivingRouteResult {
  polyline: Coordinates[];
  distanceM: number;
  durationMin: number;
  /** Traffic-aware ETA when Routes API is used */
  durationInTrafficMin: number | null;
  steps: RouteStep[];
}

const ROUTES_FIELD_MASK = [
  "routes.distanceMeters",
  "routes.duration",
  "routes.staticDuration",
  "routes.polyline.encodedPolyline",
  "routes.legs.steps.distanceMeters",
  "routes.legs.steps.endLocation",
  "routes.legs.steps.navigationInstruction",
  "routes.legs.steps.polyline.encodedPolyline",
].join(",");

function haversineM(a: Coordinates, b: Coordinates): number {
  return distanceMeters(a, b);
}

export function parseGoogleDurationSeconds(value: string | undefined): number {
  if (!value) return 0;
  const match = /^(\d+(?:\.\d+)?)s$/.exec(value.trim());
  return match ? Math.round(Number(match[1])) : 0;
}

function latLngFromApi(point?: {
  latLng?: { latitude?: number; longitude?: number };
}): Coordinates | null {
  const lat = point?.latLng?.latitude;
  const lng = point?.latLng?.longitude;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  return { lat, lng };
}

export function straightLineRoute(
  origin: Coordinates,
  dest: Coordinates
): DrivingRouteResult {
  const distanceM = Math.round(haversineM(origin, dest));
  const durationMin = Math.max(1, Math.round(distanceM / 500));
  return {
    polyline: [origin, dest],
    distanceM,
    durationMin,
    durationInTrafficMin: null,
    steps: [
      {
        instruction: "Head to destination",
        distanceM,
        maneuver: "STRAIGHT",
        end: dest,
      },
    ],
  };
}

function mapRoutesApiSteps(
  legs: Array<{
    steps?: Array<{
      distanceMeters?: number;
      endLocation?: { latLng?: { latitude?: number; longitude?: number } };
      navigationInstruction?: {
        instructions?: string;
        maneuver?: string;
      };
      polyline?: { encodedPolyline?: string };
    }>;
  }> | undefined
): { steps: RouteStep[]; stepPolylines: Coordinates[][] } {
  const steps: RouteStep[] = [];
  const stepPolylines: Coordinates[][] = [];

  for (const leg of legs ?? []) {
    for (const step of leg.steps ?? []) {
      const end = latLngFromApi(step.endLocation);
      if (!end) continue;

      const encoded = step.polyline?.encodedPolyline;
      if (encoded) {
        stepPolylines.push(decodePolyline(encoded));
      }

      steps.push({
        instruction:
          step.navigationInstruction?.instructions?.trim() || "Continue",
        distanceM: Math.round(step.distanceMeters ?? 0),
        maneuver: step.navigationInstruction?.maneuver ?? null,
        end,
      });
    }
  }

  return { steps, stepPolylines };
}

async function fetchRoutesApi(
  apiKey: string,
  origin: Coordinates,
  dest: Coordinates
): Promise<DrivingRouteResult | null> {
  const res = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": ROUTES_FIELD_MASK,
    },
    body: JSON.stringify({
      origin: {
        location: { latLng: { latitude: origin.lat, longitude: origin.lng } },
      },
      destination: {
        location: { latLng: { latitude: dest.lat, longitude: dest.lng } },
      },
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_AWARE",
      computeAlternativeRoutes: false,
      languageCode: "en-US",
      units: "METRIC",
    }),
  });

  if (!res.ok) return null;

  const data = (await res.json()) as {
    routes?: Array<{
      distanceMeters?: number;
      duration?: string;
      staticDuration?: string;
      polyline?: { encodedPolyline?: string };
      legs?: Array<{
        steps?: Array<{
          distanceMeters?: number;
          endLocation?: { latLng?: { latitude?: number; longitude?: number } };
          navigationInstruction?: {
            instructions?: string;
            maneuver?: string;
          };
          polyline?: { encodedPolyline?: string };
        }>;
      }>;
    }>;
  };

  const route = data.routes?.[0];
  if (!route) return null;

  const { steps, stepPolylines } = mapRoutesApiSteps(route.legs);
  const overviewEncoded = route.polyline?.encodedPolyline;
  const polyline =
    stepPolylines.length >= 2
      ? mergePolylines(stepPolylines)
      : overviewEncoded
        ? decodePolyline(overviewEncoded)
        : [];

  if (polyline.length < 2) return null;

  const durationSec = parseGoogleDurationSeconds(route.duration);
  const staticSec = parseGoogleDurationSeconds(route.staticDuration);

  return {
    polyline,
    distanceM: Math.round(route.distanceMeters ?? haversineM(origin, dest)),
    durationMin: Math.max(1, Math.round(durationSec / 60)),
    durationInTrafficMin:
      durationSec > 0 && staticSec > 0 && durationSec !== staticSec
        ? Math.max(1, Math.round(durationSec / 60))
        : durationSec > 0
          ? Math.max(1, Math.round(durationSec / 60))
          : null,
    steps,
  };
}

async function fetchLegacyDirectionsApi(
  apiKey: string,
  origin: Coordinates,
  dest: Coordinates
): Promise<DrivingRouteResult | null> {
  const url =
    `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}` +
    `&destination=${dest.lat},${dest.lng}&key=${apiKey}&mode=driving`;

  const res = await fetch(url);
  if (!res.ok) return null;

  const data = (await res.json()) as {
    routes?: Array<{
      overview_polyline?: { points?: string };
      legs?: Array<{
        distance?: { value?: number };
        duration?: { value?: number };
        steps?: Array<{
          html_instructions?: string;
          distance?: { value?: number };
          maneuver?: string;
          end_location?: { lat: number; lng: number };
          polyline?: { points?: string };
        }>;
      }>;
    }>;
    status?: string;
  };

  if (data.status !== "OK" || !data.routes?.length) return null;

  const route = data.routes[0];
  const leg = route.legs?.[0];
  const encoded = route.overview_polyline?.points;
  if (!encoded || !leg) return null;

  const stepPolylines: Coordinates[][] = [];
  const steps: RouteStep[] = [];

  for (const step of leg.steps ?? []) {
    const end = step.end_location
      ? { lat: step.end_location.lat, lng: step.end_location.lng }
      : null;
    if (!end) continue;
    if (step.polyline?.points) {
      stepPolylines.push(decodePolyline(step.polyline.points));
    }
    const instruction = (step.html_instructions ?? "Continue")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    steps.push({
      instruction: instruction || "Continue",
      distanceM: Math.round(step.distance?.value ?? 0),
      maneuver: step.maneuver ?? null,
      end,
    });
  }

  return {
    polyline:
      stepPolylines.length >= 2
        ? mergePolylines(stepPolylines)
        : decodePolyline(encoded),
    distanceM: Math.round(leg.distance?.value ?? haversineM(origin, dest)),
    durationMin: Math.max(1, Math.round((leg.duration?.value ?? 0) / 60)),
    durationInTrafficMin: null,
    steps,
  };
}

/** Traffic-aware route via Routes API, with legacy Directions fallback. */
export async function fetchDrivingRoute(
  apiKey: string,
  origin: Coordinates,
  dest: Coordinates
): Promise<DrivingRouteResult> {
  if (!apiKey) return straightLineRoute(origin, dest);

  try {
    const routesResult = await fetchRoutesApi(apiKey, origin, dest);
    if (routesResult) return routesResult;
  } catch {
    // Fall through to legacy API.
  }

  try {
    const legacy = await fetchLegacyDirectionsApi(apiKey, origin, dest);
    if (legacy) return legacy;
  } catch {
    // Fall through to straight line.
  }

  return straightLineRoute(origin, dest);
}

export interface NextManeuver {
  step: RouteStep;
  distanceM: number;
}

/** Next driving instruction ahead of the driver's current position. */
export function getNextManeuver(
  steps: RouteStep[],
  driver: Coordinates | null | undefined,
  thresholdM = 35
): NextManeuver | null {
  if (!steps.length || !driver) return null;

  let nearestIdx = 0;
  let nearestDist = distanceMeters(driver, steps[0].end);

  for (let i = 1; i < steps.length; i++) {
    const dist = distanceMeters(driver, steps[i].end);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearestIdx = i;
    }
  }

  const nearest = steps[nearestIdx];
  const distanceM = Math.round(nearestDist);

  if (distanceM <= thresholdM && nearestIdx < steps.length - 1) {
    const next = steps[nearestIdx + 1];
    return {
      step: next,
      distanceM: Math.round(distanceMeters(driver, next.end)),
    };
  }

  return { step: nearest, distanceM };
}
