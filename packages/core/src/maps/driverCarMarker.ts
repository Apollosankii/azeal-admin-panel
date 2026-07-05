export type DriverCarMarkerTier = "fleet" | "active";

/** Geographic anchor — valid after tight-crop master asset (symmetric padding). */
export const DRIVER_CAR_MARKER_ANCHOR = { x: 0.5, y: 0.5 } as const;

/** Master PNG height / width (ride-card clay car, hood points up). */
export const DRIVER_CAR_MARKER_ASPECT_RATIO = 1.595;

export const DRIVER_CAR_MARKER_TIERS = {
  fleet: {
    height: 24,
    opacity: 0.92,
    zIndex: 12,
  },
  active: {
    height: 28,
    opacity: 1,
    zIndex: 18,
  },
} as const satisfies Record<
  DriverCarMarkerTier,
  { height: number; opacity: number; zIndex: number }
>;

export function buildDriverCarDimensions(tier: DriverCarMarkerTier): {
  width: number;
  height: number;
} {
  const height = DRIVER_CAR_MARKER_TIERS[tier].height;
  const width = Math.round(height / DRIVER_CAR_MARKER_ASPECT_RATIO);
  return { width, height };
}

/** Larger display sizes for admin web map overlays (mobile keeps bundled @1x tiers). */
export const DRIVER_CAR_MARKER_ADMIN_TIERS = {
  fleet: { height: 32 },
  active: { height: 36 },
} as const satisfies Record<DriverCarMarkerTier, { height: number }>;

export function buildDriverCarAdminDimensions(tier: DriverCarMarkerTier): {
  width: number;
  height: number;
} {
  const height = DRIVER_CAR_MARKER_ADMIN_TIERS[tier].height;
  const width = Math.round(height / DRIVER_CAR_MARKER_ASPECT_RATIO);
  return { width, height };
}

/** Admin web marker SVG paths (served from public/). */
export const DRIVER_CAR_MARKER_URLS = {
  fleet: "/markers/driver-car-fleet.svg?v=11",
  active: "/markers/driver-car-active.svg?v=11",
} as const;

/** Sharper map pins — @2x asset displayed at logical tier size. */
export const DRIVER_CAR_MARKER_URLS_2X = {
  fleet: "/markers/driver-car-fleet.svg?v=11",
  active: "/markers/driver-car-active.svg?v=11",
} as const;

/** Theme-independent SVG markers (admin legend / UI — separate from map tiles). */
export const DRIVER_CAR_MARKER_SVG_URLS = {
  fleet: "/markers/driver-car-fleet.svg?v=2",
  active: "/markers/driver-car-active.svg?v=2",
} as const;

/** Resolve a public marker path to an absolute URL for Google Maps icon loading. */
export function resolveDriverCarMarkerAssetUrl(path: string): string {
  if (typeof window === "undefined") return path;
  return new URL(path, window.location.origin).href;
}
