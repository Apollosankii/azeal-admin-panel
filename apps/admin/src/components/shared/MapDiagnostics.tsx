import type { AdminLiveTrackingDiagnostics } from "@/lib/api";
import { AlertCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function MapDiagnostics({
  diagnostics,
  isError,
  errorMessage,
  className,
}: {
  diagnostics?: AdminLiveTrackingDiagnostics;
  isError?: boolean;
  errorMessage?: string;
  className?: string;
}) {
  if (isError && errorMessage) {
    return (
      <div
        className={cn(
          "flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive",
          className
        )}
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>Could not load map data: {errorMessage}</p>
      </div>
    );
  }

  if (!diagnostics) return null;

  const { driverMarkers, pickupMarkers, dropoffMarkers, riderMarkers, onlineDriverCount, onlineWithoutLocationCount } =
    diagnostics;

  const totalMarkers = driverMarkers + pickupMarkers + dropoffMarkers + riderMarkers;
  const waitingForGps =
    onlineWithoutLocationCount > 0 && driverMarkers < onlineDriverCount;

  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-xs text-muted-foreground">
        Map: {driverMarkers} driver{driverMarkers === 1 ? "" : "s"},{" "}
        {pickupMarkers} pickup{pickupMarkers === 1 ? "" : "s"},{" "}
        {dropoffMarkers} dropoff{dropoffMarkers === 1 ? "" : "s"}
        {riderMarkers > 0 ? `, ${riderMarkers} live rider${riderMarkers === 1 ? "" : "s"}` : ""}
        {totalMarkers === 0 ? " — no markers yet" : ""}
      </p>
      {waitingForGps ? (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            {onlineWithoutLocationCount} driver{onlineWithoutLocationCount === 1 ? " is" : "s are"} online
            but not on the map yet — waiting for location broadcast (up to ~60s after going online).
          </p>
        </div>
      ) : null}
    </div>
  );
}
