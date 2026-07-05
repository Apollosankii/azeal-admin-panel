import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { textDescription, textDescriptionXs, textHeading } from "@/lib/contrast-classes";
import type { AdminMapMarker } from "@/lib/api";
import { buildDriverCarAdminDimensions, buildDriverCarMarkerAssetUrl, RIDER_LOCATION_MARKER } from "@/lib/maps/config";

function projectMarkers(markers: AdminMapMarker[]) {
  if (markers.length === 0) return [];

  const lats = markers.map((m) => m.lat);
  const lngs = markers.map((m) => m.lng);
  let minLat = Math.min(...lats);
  let maxLat = Math.max(...lats);
  let minLng = Math.min(...lngs);
  let maxLng = Math.max(...lngs);

  const padLat = (maxLat - minLat) * 0.12 || 0.01;
  const padLng = (maxLng - minLng) * 0.12 || 0.01;
  minLat -= padLat;
  maxLat += padLat;
  minLng -= padLng;
  maxLng += padLng;

  const latSpan = maxLat - minLat || 1;
  const lngSpan = maxLng - minLng || 1;

  return markers.map((marker) => ({
    ...marker,
    x: ((marker.lng - minLng) / lngSpan) * 100,
    y: (1 - (marker.lat - minLat) / latSpan) * 100,
  }));
}

const markerColors: Record<AdminMapMarker["kind"], string> = {
  driver: "bg-[#2563EB]",
  pickup: "bg-[#16A34A]",
  dropoff: "bg-[#DC2626]",
  rider: "bg-[#C8A427]",
};

export function MapPlaceholder({
  className,
  label = "Map integration ready — Google Maps",
  fullScreen = false,
  markers = [],
  errorTitle,
  errorDetail,
}: {
  className?: string;
  label?: string;
  fullScreen?: boolean;
  markers?: AdminMapMarker[];
  errorTitle?: string;
  errorDetail?: string;
}) {
  const projected = projectMarkers(markers);
  const hasMarkers = projected.length > 0;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC]",
        "dark:border-border dark:bg-gradient-to-br dark:from-slate-900 dark:to-slate-950",
        fullScreen ? "min-h-[calc(100vh-8rem)]" : "min-h-[280px]",
        className
      )}
    >
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808010_1px,transparent_1px),linear-gradient(to_bottom,#80808010_1px,transparent_1px)] bg-[size:24px_24px] dark:opacity-[0.08]" />

      {errorTitle ? (
        <div className="absolute inset-x-0 top-0 z-20 border-b border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm dark:border-red-900/50 dark:bg-red-950/40">
          <p className="font-medium text-[#991B1B] dark:text-red-200">{errorTitle}</p>
          {errorDetail ? (
            <p className="mt-1 text-xs text-[#7F1D1D]/90 dark:text-red-300/90">{errorDetail}</p>
          ) : null}
        </div>
      ) : null}

      {hasMarkers ? (
        <>
          {projected.map((marker) => (
            <div
              key={marker.id}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
              title={marker.label}
            >
              {marker.kind === "driver" ? (
                <img
                  src={buildDriverCarMarkerAssetUrl(
                    marker.driverTier === "active" || marker.driverStatus === "busy"
                      ? "active"
                      : "fleet"
                  )}
                  alt=""
                  className="map-driver-car-icon w-auto"
                  style={{
                    height: buildDriverCarAdminDimensions(
                      marker.driverTier === "active" || marker.driverStatus === "busy"
                        ? "active"
                        : "fleet"
                    ).height,
                  }}
                  aria-hidden
                />
              ) : marker.kind === "rider" ? (
                <span className="flex flex-col items-center" aria-hidden>
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-md border border-white/50 shadow-md"
                    style={{ backgroundColor: RIDER_LOCATION_MARKER.color }}
                  >
                    <span className="h-2 w-2 rounded-full bg-white" />
                  </span>
                  <span
                    className="mt-0.5 h-1 w-1.5 rounded-full"
                    style={{ backgroundColor: RIDER_LOCATION_MARKER.color }}
                  />
                </span>
              ) : (
                <span
                  className={cn(
                    "block h-3 w-3 rounded-full border-2 border-white shadow-md",
                    markerColors[marker.kind]
                  )}
                />
              )}
            </div>
          ))}
          <div
            className={cn(
              "absolute left-3 top-3 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-medium dark:border-border dark:bg-card",
              textHeading,
              errorTitle && "top-16"
            )}
          >
            {markers.length} live point{markers.length === 1 ? "" : "s"}
          </div>
        </>
      ) : (
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center",
            textDescription,
            errorTitle && "pt-16"
          )}
        >
          <div className="rounded-full border border-[#E2E8F0] bg-white p-4 dark:border-border dark:bg-card">
            <MapPin className="h-8 w-8 text-[#2563EB] dark:text-primary" />
          </div>
          <p className={cn("text-sm font-medium", textHeading)}>{label}</p>
          {!errorTitle ? (
            <p className={textDescriptionXs}>Driver markers &amp; ride routes overlay</p>
          ) : null}
        </div>
      )}
    </div>
  );
}

export const MAP_API_BLOCKED_MESSAGE = {
  title: "Google Maps blocked for this browser",
  detail:
    "Your key works on mobile but is restricted for web. In Google Cloud Console → Credentials, create or edit a browser key: enable Maps JavaScript API, set Application restrictions to HTTP referrers (http://localhost:5173/*), then set VITE_GOOGLE_MAPS_WEB_API_KEY in .env.local.",
};
