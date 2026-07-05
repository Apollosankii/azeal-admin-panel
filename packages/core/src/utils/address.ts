export type GeocodeAddressResult = {
  formatted_address?: string;
  types?: string[];
  geometry?: {
    location?: {
      lat: number;
      lng: number;
    };
  };
};

/** Shown while reverse-geocoding GPS; never persisted as pickup_address. */
export const PICKUP_LOCATING_LABEL = "Locating…";

export const GPS_PLACEHOLDER_ADDRESSES = [
  "Current location",
  PICKUP_LOCATING_LABEL,
  "Pickup location",
  "Drop-off location",
] as const;

export function isGpsPlaceholderAddress(address?: string | null): boolean {
  if (!address?.trim()) return true;
  const normalized = address.trim().toLowerCase();
  return GPS_PLACEHOLDER_ADDRESSES.some(
    (placeholder) => placeholder.toLowerCase() === normalized
  );
}

/** Short coordinate label when geocoding is unavailable (not a fake street name). */
export function formatCoordinateFallback(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

const PREFERRED_ADDRESS_TYPES = [
  "street_address",
  "route",
  "premise",
  "subpremise",
  "establishment",
  "point_of_interest",
  "neighborhood",
  "sublocality",
  "sublocality_level_1",
  "locality",
  "administrative_area_level_2",
] as const;

/** Google often returns Plus Codes like "JKQ+87C, Nairobi, Kenya" as the first result. */
export function isLikelyPlusCodeAddress(address: string): boolean {
  const trimmed = address.trim();
  if (!trimmed) return false;
  const head = trimmed.split(",")[0]?.trim() ?? trimmed;
  return /[23456789CFGHJMPQRVWX]{2,}\+[23456789CFGHJMPQRVWX]{2,}/i.test(head);
}

export function pickDisplayGeocodeResult(
  results: GeocodeAddressResult[]
): string | null {
  if (!results.length) return null;

  const withAddress = results.filter((row) => row.formatted_address?.trim());
  if (!withAddress.length) return null;

  for (const preferred of PREFERRED_ADDRESS_TYPES) {
    const match = withAddress.find(
      (row) =>
        row.types?.includes(preferred) && !row.types?.includes("plus_code")
    );
    if (match?.formatted_address) return match.formatted_address;
  }

  const nonPlusCode = withAddress.find((row) => !row.types?.includes("plus_code"));
  return nonPlusCode?.formatted_address ?? withAddress[0].formatted_address ?? null;
}

/** Shorten long addresses for compact UI rows. */
export function shortenDisplayAddress(address: string, maxLen = 72): string {
  const trimmed = address.trim();
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, maxLen - 1).trimEnd()}…`;
}
