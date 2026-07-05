import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { CancelRideDialog } from "@/components/shared/CancelRideDialog";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { MapDiagnostics } from "@/components/shared/MapDiagnostics";
import { MapLegend } from "@/components/shared/MapLegend";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { useToast } from "@/components/shared/toast";
import { MapContainer } from "@/components/shared/MapContainer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import {
  useAdminDispatchQueue,
  useAdminLiveTracking,
  useCancelRide,
  useRematchRide,
} from "@/hooks";
import { cn, formatKes, shortId } from "@/lib/utils";
import { surfaceRowHover } from "@/lib/contrast-classes";
import { AlertTriangle, Clock, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/command-center")({
  component: CommandCenterPage,
});

function waitMinutes(createdAt: string): number {
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / 60_000);
}

function CommandCenterPage() {
  const liveQuery = useAdminLiveTracking();
  const dispatchQuery = useAdminDispatchQueue();
  const cancelRide = useCancelRide();
  const rematchRide = useRematchRide();
  const toast = useToast();
  const [cancelRideId, setCancelRideId] = useState<string | null>(null);
  const [rematchRideId, setRematchRideId] = useState<string | null>(null);

  const activeRides = liveQuery.data?.rides ?? [];
  const onlineDrivers = liveQuery.data?.drivers ?? [];
  const alerts = liveQuery.data?.alerts ?? [];
  const markers = liveQuery.data?.markers ?? [];
  const diagnostics = liveQuery.data?.diagnostics;
  const dispatchQueue = dispatchQuery.data ?? [];

  const handleCancel = (reason: string) => {
    if (!cancelRideId) return;
    cancelRide.mutate(
      { rideId: cancelRideId, reason },
      {
        onSuccess: () => {
          setCancelRideId(null);
          toast.success("Ride cancelled.");
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleRematch = () => {
    if (!rematchRideId) return;
    rematchRide.mutate(rematchRideId, {
      onSuccess: () => {
        setRematchRideId(null);
        toast.success("Rematch requested.");
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Command center"
        description="Live network map, dispatch queue, and ops alerts"
        actions={
          <Badge variant="live" className="gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse-live" />
            Live
          </Badge>
        }
      />

      <CancelRideDialog
        open={cancelRideId !== null}
        onOpenChange={(open) => !open && setCancelRideId(null)}
        loading={cancelRide.isPending}
        onConfirm={handleCancel}
      />

      <ConfirmDialog
        open={rematchRideId !== null}
        onOpenChange={(open) => !open && setRematchRideId(null)}
        title="Rematch driver?"
        description="This will attempt to find a new driver for this ride."
        confirmLabel="Rematch"
        loading={rematchRide.isPending}
        onConfirm={handleRematch}
      />

      <QueryState
        isLoading={liveQuery.isLoading}
        isError={liveQuery.isError}
        error={liveQuery.error}
        onRetry={() => liveQuery.refetch()}
      >
        <div className="mb-3 space-y-2">
          <MapLegend />
          <MapDiagnostics
            diagnostics={diagnostics}
            isError={liveQuery.isError}
            errorMessage={liveQuery.error?.message}
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          <div className="xl:col-span-3 space-y-4">
            <MapContainer fullScreen label="Command center map" markers={markers} />

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Dispatch queue
                  <Badge variant="secondary">{dispatchQueue.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {dispatchQueue.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No stale unmatched rides.</p>
                ) : (
                  dispatchQueue.map((ride) => (
                    <div
                      key={ride.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-xs">{shortId(ride.id)}</p>
                        <p className="text-sm truncate">
                          {ride.rider} · {ride.status.replace("_", " ")} · waiting {waitMinutes(ride.createdAt)}m
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {ride.pickup} → {ride.dropoff}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={rematchRide.isPending}
                          onClick={() => setRematchRideId(ride.id)}
                        >
                          <RefreshCw className="h-3.5 w-3.5 mr-1" />
                          Rematch
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={cancelRide.isPending}
                          onClick={() => setCancelRideId(ride.id)}
                        >
                          Cancel
                        </Button>
                        <Link to="/rides/$id" params={{ id: ride.id }}>
                          <Button size="sm" variant="ghost">
                            Details
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center justify-between">
                  Active rides
                  <Badge variant="live">{activeRides.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-48 overflow-y-auto">
                {activeRides.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No active rides.</p>
                ) : (
                  activeRides.map((r) => (
                    <Link key={r.id} to="/rides/$id" params={{ id: r.id }} className={cn("block rounded-lg border p-2 text-sm", surfaceRowHover)}>
                      <p className="font-mono text-xs">{shortId(r.id)}</p>
                      <p className="text-muted-foreground text-xs truncate">
                        {r.rider} · {r.status.replace("_", " ")}
                      </p>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Online drivers ({onlineDrivers.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-40 overflow-y-auto">
                {onlineDrivers.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No drivers online.</p>
                ) : (
                  onlineDrivers.map((d) => (
                    <div key={d.id} className="flex justify-between text-sm">
                      <span>{d.name}</span>
                      <Badge variant={statusBadgeVariant(d.status)} className="text-[10px]">
                        {d.status}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Alerts
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                {alerts.map((alert) => (
                  <p key={alert}>{alert}</p>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
          {activeRides.map((ride) => (
            <Card key={ride.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex justify-between items-start">
                  <span className="font-mono text-xs">{shortId(ride.id)}</span>
                  <Badge variant={statusBadgeVariant(ride.status)}>
                    {ride.status.replace("_", " ")}
                  </Badge>
                </div>
                <p className="text-sm font-medium">{ride.rider}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {ride.pickup} → {ride.dropoff}
                </p>
                <p className="text-sm">{formatKes(ride.fareKes)}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </QueryState>
    </>
  );
}
