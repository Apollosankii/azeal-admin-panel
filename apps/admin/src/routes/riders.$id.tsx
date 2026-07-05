import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  useAdminRiderDetail,
  useAdminRiderRides,
  useReinstateRider,
  useSuspendRider,
} from "@/hooks";
import { callDeleteUserAccount } from "@ride-hailing/core";
import { formatKes, initials, shortId } from "@/lib/utils";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/riders/$id")({
  component: RiderDetailPage,
});

function RiderDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const detailQuery = useAdminRiderDetail(id);
  const ridesQuery = useAdminRiderRides(id);
  const suspendRider = useSuspendRider();
  const reinstateRider = useReinstateRider();
  const toast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const rider = detailQuery.data ?? null;

  const rides = ridesQuery.data ?? [];

  const isLoading = detailQuery.isLoading || ridesQuery.isLoading;
  const isError = detailQuery.isError || ridesQuery.isError;
  const error = detailQuery.error ?? ridesQuery.error;
  const notFound = !detailQuery.isLoading && detailQuery.data === null;

  const isSuspended = rider?.status === "suspended";
  const isActionPending = suspendRider.isPending || reinstateRider.isPending || isDeleting;

  const handleToggleSuspend = () => {
    const mutation = isSuspended ? reinstateRider : suspendRider;
    mutation.mutate(id, {
      onSuccess: () => {
        setConfirmOpen(false);
        toast.success(isSuspended ? "Rider reinstated." : "Rider suspended.");
      },
      onError: (err) => toast.error(err.message),
    });
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await callDeleteUserAccount(undefined, id);
      toast.success("Rider account deleted.");
      setDeleteOpen(false);
      navigate({ to: "/riders" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete account.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title={rider?.name ?? "Rider"}
        description="Rider profile and account details"
        actions={
          <>
            <Link to="/riders">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <Button
              variant="outline"
              disabled={isActionPending}
              onClick={() => setConfirmOpen(true)}
            >
              {isActionPending
                ? "Saving…"
                : isSuspended
                  ? "Reinstate"
                  : "Suspend"}
            </Button>
            <Button
              variant="destructive"
              disabled={isActionPending}
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Account
            </Button>
          </>
        }
      />

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={isSuspended ? "Reinstate rider?" : "Suspend rider?"}
        description={
          isSuspended
            ? "This rider will be able to book rides again."
            : "This rider will not be able to book rides until reinstated."
        }
        confirmLabel={isSuspended ? "Reinstate" : "Suspend"}
        destructive={!isSuspended}
        loading={isActionPending}
        onConfirm={handleToggleSuspend}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete rider account?"
        description="This will permanently delete the rider's account and all associated data. This action cannot be undone."
        confirmLabel="Delete Account"
        destructive
        loading={isDeleting}
        onConfirm={handleDeleteAccount}
      />

      <QueryState
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => {
          detailQuery.refetch();
          ridesQuery.refetch();
        }}
        isEmpty={notFound}
        emptyMessage="Rider not found."
      >
        {rider ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              <Card>
                <CardHeader>
                  <CardTitle>Profile</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-14 w-14">
                      <AvatarFallback className="text-lg bg-primary/10 text-primary">
                        {initials(rider.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{rider.name}</p>
                      <Badge
                        variant={statusBadgeVariant(rider.status)}
                        className="mt-1"
                      >
                        {rider.status}
                      </Badge>
                    </div>
                  </div>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-[#475569] dark:text-muted-foreground">
                        Phone
                      </dt>
                      <dd>{rider.phone}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#475569] dark:text-muted-foreground">
                        Email
                      </dt>
                      <dd>{rider.email}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#475569] dark:text-muted-foreground">
                        Rating
                      </dt>
                      <dd>{rider.rating.toFixed(1)}</dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Wallet</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{formatKes(rider.walletKes)}</p>
                  <p className="text-sm text-[#475569] dark:text-muted-foreground mt-1">
                    M-Pesa wallet balance
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Saved places</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {rider.savedPlaces.length === 0 ? (
                    <p className="text-[#475569] dark:text-muted-foreground">
                      No saved places.
                    </p>
                  ) : (
                    rider.savedPlaces.map((place) => (
                      <div key={place.label} className="rounded-lg border p-3">
                        <p className="font-medium">{place.label}</p>
                        <p className="text-[#475569] dark:text-muted-foreground text-xs">
                          {place.address}
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Ride history</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {rides.length === 0 ? (
                  <p className="p-4 text-sm text-[#475569] dark:text-muted-foreground">
                    No rides yet.
                  </p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-[#F8FAFC] dark:bg-muted">
                        <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">
                          Ride
                        </th>
                        <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">
                          Route
                        </th>
                        <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">
                          Status
                        </th>
                        <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">
                          Fare
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rides.map((ride) => (
                        <tr key={ride.id} className="border-b last:border-0">
                          <td className="p-4 font-mono text-xs">
                            <Link
                              to="/rides/$id"
                              params={{ id: ride.id }}
                              className="hover:underline"
                            >
                              {shortId(ride.id)}
                            </Link>
                          </td>
                          <td className="p-4 max-w-xs truncate">
                            {ride.pickup} → {ride.dropoff}
                          </td>
                          <td className="p-4">
                            <Badge variant={statusBadgeVariant(ride.status)}>
                              {ride.status.replace("_", " ")}
                            </Badge>
                          </td>
                          <td className="p-4">{formatKes(ride.fareKes)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          </>
        ) : null}
      </QueryState>
    </>
  );
}
