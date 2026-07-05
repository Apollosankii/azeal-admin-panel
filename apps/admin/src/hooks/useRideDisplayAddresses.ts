import { useEffect, useState } from "react";
import {
  formatCoordinateFallback,
  isGpsPlaceholderAddress,
  isLikelyPlusCodeAddress,
  pickDisplayGeocodeResult,
  type GeocodeAddressResult,
} from "@ride-hailing/core";
import { getGoogleMapsApiKey } from "@/lib/maps/config";

async function reverseGeocodeAdmin(lat: number, lng: number): Promise<string | null> {
  const key = getGoogleMapsApiKey();
  if (!key || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const latLng = `${lat},${lng}`;
  const url =
    `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latLng}` +
    `&key=${key}&language=en`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status?: string;
      results?: GeocodeAddressResult[];
    };
    if (data.status !== "OK" || !data.results?.length) return null;
    return pickDisplayGeocodeResult(data.results);
  } catch {
    return null;
  }
}

function preferResolvedAddress(stored: string | null | undefined, resolved: string | null) {
  if (resolved?.trim()) return resolved.trim();
  const trimmed = stored?.trim();
  if (trimmed && !isGpsPlaceholderAddress(trimmed)) return trimmed;
  return null;
}

export function useRideDisplayAddresses(input: {
  pickupAddress?: string | null;
  dropoffAddress?: string | null;
  pickupLat?: number;
  pickupLng?: number;
  dropoffLat?: number;
  dropoffLng?: number;
}) {
  const [pickup, setPickup] = useState(input.pickupAddress?.trim() || "—");
  const [dropoff, setDropoff] = useState(input.dropoffAddress?.trim() || "—");

  useEffect(() => {
    const storedPickup = input.pickupAddress?.trim() || "—";
    const storedDropoff = input.dropoffAddress?.trim() || "—";
    setPickup(isGpsPlaceholderAddress(storedPickup) ? "—" : storedPickup);
    setDropoff(isGpsPlaceholderAddress(storedDropoff) ? "—" : storedDropoff);

    let cancelled = false;

    void (async () => {
      const pickupLat = Number(input.pickupLat);
      const pickupLng = Number(input.pickupLng);
      const dropoffLat = Number(input.dropoffLat);
      const dropoffLng = Number(input.dropoffLng);

      const [pickupResolved, dropoffResolved] = await Promise.all([
        isGpsPlaceholderAddress(input.pickupAddress)
          ? reverseGeocodeAdmin(pickupLat, pickupLng)
          : Promise.resolve(null),
        isGpsPlaceholderAddress(input.dropoffAddress)
          ? reverseGeocodeAdmin(dropoffLat, dropoffLng)
          : Promise.resolve(null),
      ]);

      if (cancelled) return;

      const nextPickup =
        preferResolvedAddress(storedPickup, pickupResolved) ??
        (isGpsPlaceholderAddress(storedPickup) && Number.isFinite(pickupLat)
          ? formatCoordinateFallback(pickupLat, pickupLng)
          : isLikelyPlusCodeAddress(storedPickup)
            ? "Pickup location"
            : storedPickup);
      const nextDropoff =
        preferResolvedAddress(storedDropoff, dropoffResolved) ??
        (isGpsPlaceholderAddress(storedDropoff) && Number.isFinite(dropoffLat)
          ? formatCoordinateFallback(dropoffLat, dropoffLng)
          : isLikelyPlusCodeAddress(storedDropoff)
            ? "Drop-off location"
            : storedDropoff);

      setPickup(nextPickup);
      setDropoff(nextDropoff);
    })();

    return () => {
      cancelled = true;
    };
  }, [
    input.pickupAddress,
    input.dropoffAddress,
    input.pickupLat,
    input.pickupLng,
    input.dropoffLat,
    input.dropoffLng,
  ]);

  return { pickupAddress: pickup, dropoffAddress: dropoff };
}
