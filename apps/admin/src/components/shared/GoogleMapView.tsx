import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GoogleMap, Marker, Polyline, useJsApiLoader } from "@react-google-maps/api";
import { cn } from "@/lib/utils";
import { textHeading } from "@/lib/contrast-classes";
import { useTheme } from "@/providers/ThemeProvider";
import type { AdminMapMarker } from "@/lib/api";
import type { DriverCarMarkerTier } from "@ride-hailing/core";
import {
  darkMapStyle,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  getGoogleMapsApiKey,
  buildDropoffMarkerIcon,
  buildPickupMarkerIcon,
  buildRiderLocationMarkerIcon,
  preloadDriverCarMarkerIcons,
  type DriverCarMarkerIconSpec,
} from "@/lib/maps/config";
import { rideRoutePairs, validMarkers } from "@/lib/maps/utils";
import {
  useAdminDrivingRoutes,
  type AdminDirectionsRequest,
} from "@/hooks/useAdminDrivingRoutes";
import {
  MAP_API_BLOCKED_MESSAGE,
  MapPlaceholder,
} from "@/components/shared/MapPlaceholder";
import { DriverCarMarkerOverlay } from "@/components/shared/DriverCarMarkerOverlay";

const MAPS_ID = "azeal-admin-google-maps";
const mapContainerStyle = { width: "100%", height: "100%" };

function markerZIndex(marker: AdminMapMarker): number {
  if (marker.kind === "driver") return 4;
  if (marker.kind === "rider") return 3;
  if (marker.kind === "pickup") return 2;
  return 1;
}

function fitMapToPoints(map: google.maps.Map, points: AdminMapMarker[]) {
  if (points.length === 0) return;

  if (points.length === 1) {
    map.setCenter({ lat: points[0].lat, lng: points[0].lng });
    map.setZoom(14);
    return;
  }

  const bounds = new google.maps.LatLngBounds();
  for (const point of points) {
    bounds.extend({ lat: point.lat, lng: point.lng });
  }
  map.fitBounds(bounds, 48);

  google.maps.event.addListenerOnce(map, "idle", () => {
    const zoom = map.getZoom();
    if (typeof zoom === "number" && zoom > 15) {
      map.setZoom(15);
    }
  });
}

type WindowWithGm = Window & { gm_authFailure?: () => void };

type TripStopIcons = {
  pickup: google.maps.Icon | null;
  dropoff: google.maps.Icon | null;
  rider: google.maps.Icon | null;
};

type DriverIconSpecs = {
  fleet: DriverCarMarkerIconSpec;
  active: DriverCarMarkerIconSpec;
};

function driverTierForMarker(marker: AdminMapMarker): DriverCarMarkerTier {
  if (marker.driverTier) return marker.driverTier;
  return marker.driverStatus === "busy" ? "active" : "fleet";
}

function buildTripStopIcons(): TripStopIcons {
  return {
    pickup: buildPickupMarkerIcon(),
    dropoff: buildDropoffMarkerIcon(),
    rider: buildRiderLocationMarkerIcon(),
  };
}

export function GoogleMapView({
  markers,
  className,
  fullScreen = false,
  showRoutes = true,
  directionRequests = [],
}: {
  markers: AdminMapMarker[];
  className?: string;
  fullScreen?: boolean;
  showRoutes?: boolean;
  directionRequests?: AdminDirectionsRequest[];
}) {
  const { theme } = useTheme();
  const apiKey = getGoogleMapsApiKey();
  const mapRef = useRef<google.maps.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [runtimeBlocked, setRuntimeBlocked] = useState(false);
  const [driverIconsReady, setDriverIconsReady] = useState(false);
  const [driverSpecs, setDriverSpecs] = useState<DriverIconSpecs | null>(null);
  const [tripStopIcons, setTripStopIcons] = useState<TripStopIcons>({
    pickup: null,
    dropoff: null,
    rider: null,
  });

  const points = useMemo(() => validMarkers(markers), [markers]);

  const allDirectionRequests = useMemo(() => {
    const fromMarkers: AdminDirectionsRequest[] = rideRoutePairs(points).map(
      ({ rideId, pickup, dropoff }) => ({
        id: rideId,
        pickup,
        dropoff,
      })
    );

    const seen = new Set<string>();
    const merged: AdminDirectionsRequest[] = [];
    for (const request of [...fromMarkers, ...directionRequests]) {
      if (seen.has(request.id)) continue;
      seen.add(request.id);
      merged.push(request);
    }
    return merged;
  }, [points, directionRequests]);

  const routes = useAdminDrivingRoutes(allDirectionRequests, showRoutes, mapReady);

  const { isLoaded, loadError } = useJsApiLoader({
    id: MAPS_ID,
    googleMapsApiKey: apiKey ?? "",
  });

  const loadDriverMarkerAssets = useCallback(async () => {
    try {
      const specs = await preloadDriverCarMarkerIcons();
      setDriverSpecs(specs);
      setDriverIconsReady(true);
    } catch (error) {
      setDriverIconsReady(false);
      setDriverSpecs(null);
      if (import.meta.env.DEV) {
        console.warn("[GoogleMapView] Driver car marker preload failed:", error);
      }
    }
  }, []);

  const handleMapLoad = useCallback(
    (map: google.maps.Map) => {
      mapRef.current = map;
      setMapReady(true);
      setTripStopIcons(buildTripStopIcons());
      void loadDriverMarkerAssets();
      fitMapToPoints(map, points);
    },
    [loadDriverMarkerAssets, points]
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    fitMapToPoints(map, points);
  }, [mapReady, points]);

  useEffect(() => {
    if (!mapReady || !isLoaded) return;
    setTripStopIcons(buildTripStopIcons());
    void loadDriverMarkerAssets();
  }, [isLoaded, loadDriverMarkerAssets, mapReady]);

  useEffect(() => {
    const win = window as WindowWithGm;
    const previous = win.gm_authFailure;
    win.gm_authFailure = () => setRuntimeBlocked(true);
    return () => {
      win.gm_authFailure = previous;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || runtimeBlocked) return;
    const timer = window.setTimeout(() => {
      if (document.querySelector(".gm-err-container")) {
        setRuntimeBlocked(true);
      }
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [isLoaded, runtimeBlocked]);

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const message = event.message ?? "";
      if (
        message.includes("ApiTargetBlockedMapError") ||
        message.includes("RefererNotAllowedMapError") ||
        message.includes("InvalidKeyMapError")
      ) {
        setRuntimeBlocked(true);
      }
    };
    window.addEventListener("error", onError);
    return () => window.removeEventListener("error", onError);
  }, []);

  if (!apiKey) return null;

  const blocked = runtimeBlocked || Boolean(loadError);

  if (blocked) {
    return (
      <MapPlaceholder
        className={className}
        fullScreen={fullScreen}
        markers={markers}
        errorTitle={MAP_API_BLOCKED_MESSAGE.title}
        errorDetail={
          loadError?.message
            ? `${MAP_API_BLOCKED_MESSAGE.detail} (${loadError.message})`
            : MAP_API_BLOCKED_MESSAGE.detail
        }
      />
    );
  }

  const minHeightClass = fullScreen
    ? "min-h-[calc(100vh-8rem)]"
    : "min-h-[280px]";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-md border border-[#E2E8F0] dark:border-border",
        minHeightClass,
        className
      )}
    >
      {!isLoaded ? (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F8FAFC] dark:bg-card">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : (
        <div className="absolute inset-0">
          <GoogleMap
            mapContainerStyle={mapContainerStyle}
            center={DEFAULT_MAP_CENTER}
            zoom={DEFAULT_MAP_ZOOM}
            options={{
              disableDefaultUI: false,
              zoomControl: true,
              mapTypeControl: false,
              streetViewControl: false,
              fullscreenControl: fullScreen,
              minZoom: 8,
              maxZoom: 18,
              styles: theme === "dark" ? darkMapStyle : undefined,
            }}
            onLoad={handleMapLoad}
            onUnmount={() => {
              mapRef.current = null;
              setMapReady(false);
              setDriverIconsReady(false);
              setDriverSpecs(null);
              setTripStopIcons({
                pickup: null,
                dropoff: null,
                rider: null,
              });
            }}
          >
            {routes.map((path, index) => (
              <Polyline
                key={`route-${index}`}
                path={path}
                options={{
                  strokeColor: "#2563EB",
                  strokeOpacity: 0.75,
                  strokeWeight: 4,
                  geodesic: true,
                }}
              />
            ))}
            {driverIconsReady && driverSpecs
              ? points
                  .filter((point) => point.kind === "driver")
                  .map((point) => {
                    const tier = driverTierForMarker(point);
                    const spec = tier === "active" ? driverSpecs.active : driverSpecs.fleet;
                    return (
                      <DriverCarMarkerOverlay
                        key={point.id}
                        marker={point}
                        spec={spec}
                        zIndex={markerZIndex(point)}
                      />
                    );
                  })
              : null}
            {points.map((point) => {
              if (point.kind === "driver") return null;

              const icon =
                point.kind === "pickup"
                  ? tripStopIcons.pickup
                  : point.kind === "dropoff"
                    ? tripStopIcons.dropoff
                    : point.kind === "rider"
                      ? tripStopIcons.rider
                      : null;

              if (!icon) return null;

              return (
                <Marker
                  key={point.id}
                  position={{ lat: point.lat, lng: point.lng }}
                  title={point.label}
                  icon={icon}
                  zIndex={markerZIndex(point)}
                />
              );
            })}
          </GoogleMap>
        </div>
      )}

      {points.length > 0 && isLoaded ? (
        <div
          className={cn(
            "pointer-events-none absolute left-3 top-3 rounded-md border border-[#E2E8F0] bg-white/95 px-2 py-1 text-xs font-medium shadow-sm backdrop-blur dark:border-border dark:bg-card/95",
            textHeading
          )}
        >
          {points.length} live point{points.length === 1 ? "" : "s"}
        </div>
      ) : null}
    </div>
  );
}
