/** Default map center — Nairobi CBD */
import {
  buildDriverCarAdminDimensions,
  buildDriverCarDimensions,
  DRIVER_CAR_MARKER_ANCHOR,
  DRIVER_CAR_MARKER_URLS,
  DRIVER_CAR_MARKER_URLS_2X,
  resolveDriverCarMarkerAssetUrl,
  type DriverCarMarkerTier,
} from "@ride-hailing/core";

export {
  buildDriverCarAdminDimensions,
  buildDriverCarDimensions,
  DRIVER_CAR_MARKER_ANCHOR,
  DRIVER_CAR_MARKER_URLS,
  DRIVER_CAR_MARKER_URLS_2X,
  type DriverCarMarkerTier,
};

export type DriverCarMarkerIconSpec = {
  url: string;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
};

export function getDriverCarMarkerIconSpec(
  tier: DriverCarMarkerTier = "fleet"
): DriverCarMarkerIconSpec {
  const { width, height } = buildDriverCarAdminDimensions(tier);
  return {
    url: resolveDriverCarMarkerAssetUrl(DRIVER_CAR_MARKER_URLS_2X[tier]),
    width,
    height,
    anchorX: width * DRIVER_CAR_MARKER_ANCHOR.x,
    anchorY: height * DRIVER_CAR_MARKER_ANCHOR.y,
  };
}

function preloadImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to preload driver marker: ${url}`));
    img.src = url;
  });
}

export async function preloadDriverCarMarkerIcons(): Promise<{
  fleet: DriverCarMarkerIconSpec;
  active: DriverCarMarkerIconSpec;
}> {
  const fleet = getDriverCarMarkerIconSpec("fleet");
  const active = getDriverCarMarkerIconSpec("active");
  await Promise.all([preloadImage(fleet.url), preloadImage(active.url)]);
  return { fleet, active };
}

export const DEFAULT_MAP_CENTER = { lat: -1.2921, lng: 36.8219 } as const;

export const DEFAULT_MAP_ZOOM = 12;

/** Prefer a browser-only key when set; mobile keys are often Android/iOS-restricted. */
export function getGoogleMapsApiKey(): string | undefined {
  const candidates = [
    import.meta.env.VITE_GOOGLE_MAPS_WEB_API_KEY,
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    import.meta.env.VITE_MAPS_API_KEY,
  ];
  for (const key of candidates) {
    if (typeof key === "string" && key.trim().length > 0) {
      return key.trim();
    }
  }
  return undefined;
}

/** Google Maps dark theme aligned with admin panel */
export const darkMapStyle: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#1a1d24" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#9aa0a6" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1a1d24" }, { weight: 2 }] },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#bdc1c6" }],
  },
  {
    featureType: "administrative.neighborhood",
    elementType: "labels.text.fill",
    stylers: [{ color: "#80868b" }],
  },
  {
    featureType: "landscape.natural",
    elementType: "geometry",
    stylers: [{ color: "#152822" }],
  },
  {
    featureType: "landscape.natural.landcover",
    elementType: "geometry",
    stylers: [{ color: "#152822" }],
  },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#1a1d24" }] },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#9aa0a6" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#152822" }],
  },
  {
    featureType: "poi.park",
    elementType: "labels.text.fill",
    stylers: [{ color: "#5a8a72" }],
  },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#30343c" }] },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#252830" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#bdc1c6" }],
  },
  {
    featureType: "road.local",
    elementType: "geometry",
    stylers: [{ color: "#282c34" }],
  },
  {
    featureType: "road.arterial",
    elementType: "geometry",
    stylers: [{ color: "#383e48" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#484f5a" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#30343c" }],
  },
  {
    featureType: "road.highway",
    elementType: "labels.text.fill",
    stylers: [{ color: "#e8eaed" }],
  },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0f2e30" }] },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#3d6b6e" }],
  },
];

export const MARKER_COLORS = {
  driver: "#2563EB",
  driver_busy: "#7C3AED",
  pickup: "#16A34A",
  dropoff: "#DC2626",
  rider: "#C8A427",
} as const;

/** Clay pickup pin — matches rider app `PickupDropoffPin` brand gold. */
export const RIDER_LOCATION_MARKER = {
  color: "#C8A427",
  height: 48,
  width: 32,
} as const;

function buildRiderLocationMarkerSvg(): string {
  const gold = RIDER_LOCATION_MARKER.color;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="48" viewBox="0 0 32 48" fill="none">
  <ellipse cx="16" cy="46" rx="5.5" ry="2.5" fill="rgba(0,0,0,0.14)"/>
  <ellipse cx="16" cy="44" rx="4.5" ry="2.2" fill="${gold}" stroke="rgba(255,255,255,0.45)" stroke-width="1.2"/>
  <rect x="14" y="27" width="4" height="17" rx="2" fill="${gold}"/>
  <rect x="14.6" y="28" width="1.4" height="15" rx="0.7" fill="rgba(255,255,255,0.35)"/>
  <rect x="4" y="4" width="24" height="24" rx="7" fill="${gold}" stroke="rgba(255,255,255,0.35)" stroke-width="1"/>
  <path d="M5 9 Q16 2 27 9 L27 14 Q16 8 5 14 Z" fill="rgba(255,255,255,0.32)"/>
  <circle cx="16" cy="16" r="5" fill="#FFFFFF" fill-opacity="0.9"/>
  <circle cx="16" cy="16" r="2.2" fill="${gold}"/>
</svg>`;
}

export function buildRiderLocationMarkerIcon(): google.maps.Icon | null {
  if (typeof google === "undefined" || !google.maps?.Size) return null;

  const { width, height } = RIDER_LOCATION_MARKER;
  const url = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(buildRiderLocationMarkerSvg())}`;
  return {
    url,
    scaledSize: new google.maps.Size(width, height),
    anchor: new google.maps.Point(width / 2, height - 2),
  };
}

function buildTripStopPinSvg(color: string, label: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="48" viewBox="0 0 32 48" fill="none">
  <ellipse cx="16" cy="46" rx="5.5" ry="2.5" fill="rgba(0,0,0,0.14)"/>
  <ellipse cx="16" cy="44" rx="4.5" ry="2.2" fill="${color}" stroke="rgba(255,255,255,0.45)" stroke-width="1.2"/>
  <rect x="14" y="27" width="4" height="17" rx="2" fill="${color}"/>
  <rect x="4" y="4" width="24" height="24" rx="7" fill="${color}" stroke="rgba(255,255,255,0.35)" stroke-width="1"/>
  <circle cx="16" cy="16" r="5" fill="#FFFFFF" fill-opacity="0.95"/>
  <text x="16" y="19" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="${color}">${label}</text>
</svg>`;
}

const TRIP_STOP_PIN = { width: 32, height: 48 } as const;

export function buildPickupMarkerIcon(): google.maps.Icon | null {
  if (typeof google === "undefined" || !google.maps?.Size) return null;
  const { width, height } = TRIP_STOP_PIN;
  const url = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(buildTripStopPinSvg(MARKER_COLORS.pickup, "P"))}`;
  return {
    url,
    scaledSize: new google.maps.Size(width, height),
    anchor: new google.maps.Point(width / 2, height - 2),
  };
}

export function buildDropoffMarkerIcon(): google.maps.Icon | null {
  if (typeof google === "undefined" || !google.maps?.Size) return null;
  const { width, height } = TRIP_STOP_PIN;
  const url = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(buildTripStopPinSvg(MARKER_COLORS.dropoff, "D"))}`;
  return {
    url,
    scaledSize: new google.maps.Size(width, height),
    anchor: new google.maps.Point(width / 2, height - 2),
  };
}

/** Static PNG asset URL for legend/placeholder (same top-down source, bg removed). */
export function buildDriverCarMarkerAssetUrl(
  tier: DriverCarMarkerTier = "fleet"
): string {
  return DRIVER_CAR_MARKER_URLS[tier];
}

/**
 * Google Maps marker icon — uses standalone PNG assets (legacy Marker API fallback).
 */
export function buildDriverCarMarkerIcon(
  tier: DriverCarMarkerTier = "fleet",
  spec?: DriverCarMarkerIconSpec
): google.maps.Icon | null {
  if (typeof google === "undefined" || !google.maps?.Size) return null;

  const iconSpec = spec ?? getDriverCarMarkerIconSpec(tier);
  return {
    url: iconSpec.url,
    scaledSize: new google.maps.Size(iconSpec.width, iconSpec.height),
    anchor: new google.maps.Point(iconSpec.anchorX, iconSpec.anchorY),
  };
}
