/**
 * In-memory reverse-geocode cache.
 *
 * Coordinates are rounded to 4 decimal places (~11 m precision) to form the
 * cache key.  Each entry has a 5-minute TTL.  A separate ride-scoped cache
 * prevents re-fetching pickup / dropoff addresses for the same ride.
 */

const ROUND = 4; // decimal places
const TTL_MS = 5 * 60 * 1000;

interface CacheEntry {
  address: string;
  ts: number;
}

const geoCache = new Map<string, CacheEntry>();
const rideCache = new Map<string, CacheEntry>();

/** Max ride-cache entries to prevent unbounded growth across long-running sessions. */
const RIDE_CACHE_MAX = 200;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function coordKey(lat: number, lng: number): string {
  return `${lat.toFixed(ROUND)},${lng.toFixed(ROUND)}`;
}

function isExpired(entry: CacheEntry): boolean {
  return Date.now() - entry.ts > TTL_MS;
}

/* ------------------------------------------------------------------ */
/*  Public API — coordinate-based reverse-geocode cache                */
/* ------------------------------------------------------------------ */

export function getCachedReverseGeocode(
  lat: number,
  lng: number,
): string | null {
  const key = coordKey(lat, lng);
  const entry = geoCache.get(key);
  if (!entry) return null;
  if (isExpired(entry)) {
    geoCache.delete(key);
    return null;
  }
  return entry.address;
}

export function setCachedReverseGeocode(
  lat: number,
  lng: number,
  address: string,
): void {
  const key = coordKey(lat, lng);
  geoCache.set(key, { address, ts: Date.now() });
}

export function clearGeocodeCache(): void {
  geoCache.clear();
}

/* ------------------------------------------------------------------ */
/*  Public API — ride-scoped address cache (Section 3)                 */
/* ------------------------------------------------------------------ */

/**
 * Build a stable key for a ride's pickup or dropoff coordinate.
 * `label` should be "pickup" or "dropoff" — the pair (rideId, label) must
 * be unique because a ride's pickup and dropoff are both immutable once set.
 */
function rideEntryKey(rideId: string, label: string): string {
  return `${rideId}::${label}`;
}

export function getCachedRideAddress(
  rideId: string,
  label: "pickup" | "dropoff",
): string | null {
  const key = rideEntryKey(rideId, label);
  const entry = rideCache.get(key);
  if (!entry) return null;
  // Ride addresses are immutable — no TTL check needed.  Once cached,
  // they live until the hook unmounts or the app process dies.
  return entry.address;
}

export function setCachedRideAddress(
  rideId: string,
  label: "pickup" | "dropoff",
  address: string,
): void {
  const key = rideEntryKey(rideId, label);
  rideCache.set(key, { address, ts: Date.now() });
  // Evict oldest entry when at capacity to prevent unbounded growth
  if (rideCache.size > RIDE_CACHE_MAX) {
    const oldest = rideCache.keys().next().value;
    if (oldest !== undefined) rideCache.delete(oldest);
  }
}

export function clearRideCache(): void {
  rideCache.clear();
}
