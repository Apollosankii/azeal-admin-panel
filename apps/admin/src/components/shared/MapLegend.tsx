import { buildDriverCarMarkerAssetUrl, MARKER_COLORS, RIDER_LOCATION_MARKER } from "@/lib/maps/config";

import { cn } from "@/lib/utils";



const LEGEND_ITEMS = [

  { kind: "driver" as const, label: "Driver", image: buildDriverCarMarkerAssetUrl("fleet") },

  {

    kind: "driver_busy" as const,

    label: "Driver (on trip)",

    image: buildDriverCarMarkerAssetUrl("active"),

  },

  { kind: "pickup" as const, label: "Rider pickup", color: MARKER_COLORS.pickup },

  { kind: "dropoff" as const, label: "Dropoff", color: MARKER_COLORS.dropoff },

  {

    kind: "rider" as const,

    label: "Rider (live)",

    color: RIDER_LOCATION_MARKER.color,

    image: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(

      `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="4" fill="${RIDER_LOCATION_MARKER.color}"/><circle cx="8" cy="8" r="3" fill="#fff"/><circle cx="8" cy="8" r="1.2" fill="${RIDER_LOCATION_MARKER.color}"/></svg>`

    )}`,

  },

];



export function MapLegend({ className }: { className?: string }) {

  return (

    <div

      className={cn(

        "flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-border bg-card/95 px-3 py-2 text-xs",

        className

      )}

    >

      {LEGEND_ITEMS.map((item) => (

        <span key={item.kind} className="inline-flex items-center gap-1.5 text-muted-foreground">

          {"image" in item && item.image ? (

            <img

              src={item.image}

              alt=""

              className={cn(
                "h-5 w-auto shrink-0 object-contain",
                item.kind === "driver" || item.kind === "driver_busy"
                  ? "map-driver-car-icon"
                  : undefined
              )}

              aria-hidden

            />

          ) : (

            <span

              className="h-2.5 w-2.5 shrink-0 rounded-full border border-white shadow-sm"

              style={{ backgroundColor: "color" in item ? item.color : undefined }}

            />

          )}

          {item.label}

        </span>

      ))}

    </div>

  );

}

