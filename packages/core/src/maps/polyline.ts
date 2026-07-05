import type { Coordinates } from "../types";

/** Decode Google's encoded polyline format (Directions + Routes API). */
export function decodePolyline(encoded: string): Coordinates[] {
  const points: Coordinates[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const deltaLat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    shift = 0;
    result = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const deltaLng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += deltaLng;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }

  return points;
}

export function mergePolylines(chunks: Coordinates[][]): Coordinates[] {
  const merged: Coordinates[] = [];
  for (const chunk of chunks) {
    if (!chunk.length) continue;
    if (!merged.length) {
      merged.push(...chunk);
      continue;
    }
    const start =
      merged[merged.length - 1].lat === chunk[0].lat &&
      merged[merged.length - 1].lng === chunk[0].lng
        ? 1
        : 0;
    merged.push(...chunk.slice(start));
  }
  return merged;
}
