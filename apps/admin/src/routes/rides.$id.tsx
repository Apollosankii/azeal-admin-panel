import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { CancelRideDialog } from "@/components/shared/CancelRideDialog";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { PromptDialog } from "@/components/shared/PromptDialog";
import { QueryState } from "@/components/shared/QueryState";
import { useToast } from "@/components/shared/toast";
import { MapContainer } from "@/components/shared/MapContainer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import {
  useAdminRideDetail,
  useAdminRideDetailRealtime,
  useCancelRide,
  useRematchRide,
} from "@/hooks";
import { useRideDisplayAddresses } from "@/hooks/useRideDisplayAddresses";
import { markersFromRideDetail } from "@/lib/api";
import type { AdminDirectionsRequest } from "@/hooks/useAdminDrivingRoutes";
import { formatKes, shortId } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/rides/$id")({
  component: RideDetailPage,
});

const REMATCH_STATUSES = new Set(["requested", "matched"]);

function RideDetailPage() {
  const { id } = Route.useParams();
  const toast = useToast();
  const rideQuery = useAdminRideDetail(id);
  const cancelRide = useCancelRide();
  const rematchRide = useRematchRide();
  useAdminRideDetailRealtime(id);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rematchOpen, setRematchOpen] = useState(false);

  const ride = rideQuery.data ?? null;
  const { pickupAddress, dropoffAddress } = useRideDisplayAddresses({
    pickupAddress: ride?.pickup,
    dropoffAddress: ride?.dropoff,
    pickupLat: ride?.pickupLat,
    pickupLng: ride?.pickupLng,
    dropoffLat: ride?.dropoffLat,
    dropoffLng: ride?.dropoffLng,
  });

  const isActive = ride
    ? !["completed", "cancelled"].includes(ride.status)
    : false;
  const canRematch = ride ? REMATCH_STATUSES.has(ride.status) : false;

  const rideDirectionRequest = useMemo((): AdminDirectionsRequest | null => {
    if (!ride) return null;
    return {
      id: ride.id,
      pickup: { lat: ride.pickupLat, lng: ride.pickupLng },
      dropoff: { lat: ride.dropoffLat, lng: ride.dropoffLng },
      waypoints: ride.waypoints,
    };
  }, [ride]);

  const notFound = !rideQuery.isLoading && rideQuery.data === null;

  const handleCancel = (reason: string) => {
    cancelRide.mutate(
      { rideId: id, reason },
      {
        onSuccess: () => {
          setCancelOpen(false);
          toast.success("Ride cancelled.");
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleRematch = () => {
    rematchRide.mutate(id, {
      onSuccess: () => {
        setRematchOpen(false);
        toast.success("Driver rematch started.");
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title={ride ? `Ride ${shortId(ride.id)}` : "Ride"}
        description={
          ride ? `${pickupAddress} → ${dropoffAddress}` : "Ride details"
        }
        actions={
          <>
            <Link to="/rides">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            {isActive ? (
              <>
                {canRematch ? (
                  <Button
                    variant="outline"
                    disabled={rematchRide.isPending}
                    onClick={() => setRematchOpen(true)}
                  >
                    {rematchRide.isPending ? "Rematching…" : "Rematch"}
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  disabled={cancelRide.isPending}
                  onClick={() => setCancelOpen(true)}
                >
                  Cancel ride
                </Button>
              </>
            ) : null}
          </>
        }
      />

      <CancelRideDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        loading={cancelRide.isPending}
        onConfirm={handleCancel}
      />
      <ConfirmDialog
        open={rematchOpen}
        onOpenChange={setRematchOpen}
        title="Rematch driver?"
        description="The current driver assignment will be cleared and dispatch will find another available driver."
        confirmLabel="Rematch"
        loading={rematchRide.isPending}
        onConfirm={handleRematch}
      />

      <QueryState
        isLoading={rideQuery.isLoading}
        isError={rideQuery.isError}
        error={rideQuery.error}
        onRetry={() => rideQuery.refetch()}
        isEmpty={notFound}
        emptyMessage="Ride not found."
      >
        {ride ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              <Card>
                <CardHeader>
                  <CardTitle>Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#475569] dark:text-muted-foreground">
                      Status
                    </span>
                    <Badge variant={statusBadgeVariant(ride.status)}>
                      {ride.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#475569] dark:text-muted-foreground">
                      Fare
                    </span>
                    <span className="font-semibold">{formatKes(ride.fareKes)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#475569] dark:text-muted-foreground">
                      Distance
                    </span>
                    <span>{ride.distanceKm} km</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#475569] dark:text-muted-foreground">
                      Tier
                    </span>
                    <span className="capitalize">{ride.tier}</span>
                  </div>
                  {ride.cancellationReason ? (
                    <div className="flex justify-between gap-4">
                      <span className="text-[#475569] dark:text-muted-foreground shrink-0">
                        Cancel reason
                      </span>
                      <span className="text-right capitalize">
                        {ride.cancellationReason.replace(/_/g, " ")}
                      </span>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Rider</CardTitle>
                </CardHeader>
                <CardContent className="text-sm">
                  <p className="font-medium">{ride.rider}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Driver</CardTitle>
                </CardHeader>
                <CardContent className="text-sm">
                  <p className="font-medium">{ride.driver || "—"}</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Route</CardTitle>
                </CardHeader>
                <CardContent>
                  <MapContainer
                    className="h-[240px]"
                    markers={markersFromRideDetail(ride)}
                    directionRequests={
                      rideDirectionRequest ? [rideDirectionRequest] : []
                    }
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  {ride.events.length === 0 ? (
                    <p className="text-sm text-[#475569] dark:text-muted-foreground">
                      No timeline events recorded.
                    </p>
                  ) : (
                    <ol className="relative border-l border-border ml-2 space-y-5">
                      {ride.events.map((event, i) => (
                        <li key={`${event.status}-${event.at}-${i}`} className="ml-6">
                          <span className="absolute -left-1 mt-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
                          <p className="text-sm font-medium capitalize">
                            {event.status.replace("_", " ")}
                          </p>
                          <p className="text-xs text-[#475569] dark:text-muted-foreground">
                            {event.actor} · {new Date(event.at).toLocaleString()}
                          </p>
                        </li>
                      ))}
                    </ol>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : null}
      </QueryState>
    </>
  );
}
