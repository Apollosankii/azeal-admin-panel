import { OverlayViewF } from "@react-google-maps/api";
import type { AdminMapMarker } from "@/lib/api";
import type { DriverCarMarkerIconSpec } from "@/lib/maps/config";

export function DriverCarMarkerOverlay({
  marker,
  spec,
  zIndex,
}: {
  marker: AdminMapMarker;
  spec: DriverCarMarkerIconSpec;
  zIndex: number;
}) {
  return (
    <OverlayViewF
      position={{ lat: marker.lat, lng: marker.lng }}
      mapPaneName="overlayMouseTarget"
      zIndex={zIndex}
    >
      <div
        title={marker.label}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          transform: "translate(-50%, -50%)",
          pointerEvents: "none",
          zIndex,
        }}
      >
        <img
          src={spec.url}
          width={spec.width}
          height={spec.height}
          className="map-driver-car-icon"
          alt=""
          draggable={false}
        />
      </div>
    </OverlayViewF>
  );
}
