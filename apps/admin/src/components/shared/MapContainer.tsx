import { lazy, Suspense } from "react";
import type { AdminMapMarker } from "@/lib/api";
import type { AdminDirectionsRequest } from "@/hooks/useAdminDrivingRoutes";
import { getGoogleMapsApiKey } from "@/lib/maps/config";
import { MapPlaceholder } from "@/components/shared/MapPlaceholder";
import { Skeleton } from "@/components/ui/skeleton";

const GoogleMapView = lazy(() =>
  import("@/components/shared/GoogleMapView").then((m) => ({
    default: m.GoogleMapView,
  }))
);

function MapLoading({ className, fullScreen }: { className?: string; fullScreen?: boolean }) {
  return (
    <Skeleton
      className={fullScreen ? "absolute inset-0 rounded-none" : className ?? "h-[280px] w-full rounded-lg"}
    />
  );
}

export function MapContainer({
  className,
  label = "Map integration ready — Google Maps",
  fullScreen = false,
  markers = [],
  showRoutes = true,
  directionRequests = [],
}: {
  className?: string;
  label?: string;
  fullScreen?: boolean;
  markers?: AdminMapMarker[];
  showRoutes?: boolean;
  directionRequests?: AdminDirectionsRequest[];
}) {
  const hasApiKey = Boolean(getGoogleMapsApiKey());

  if (hasApiKey) {
    return (
      <Suspense fallback={<MapLoading className={className} fullScreen={fullScreen} />}>
        <GoogleMapView
          className={className}
          fullScreen={fullScreen}
          markers={markers}
          showRoutes={showRoutes}
          directionRequests={directionRequests}
        />
      </Suspense>
    );
  }

  const noKeyLabel =
    markers.length > 0
      ? `${markers.length} live point${markers.length === 1 ? "" : "s"} — add VITE_GOOGLE_MAPS_WEB_API_KEY for map tiles`
      : label;

  return (
    <MapPlaceholder
      className={className}
      label={noKeyLabel}
      fullScreen={fullScreen}
      markers={markers}
    />
  );
}
