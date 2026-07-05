import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { DocumentPreviewModal } from "@/components/shared/DocumentPreviewModal";
import { PageHeader } from "@/components/shared/PageHeader";
import { PromptDialog } from "@/components/shared/PromptDialog";
import { QueryState } from "@/components/shared/QueryState";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  useAdminDriverDetail,
  useAdminDriverRides,
  useApproveDriver,
  useReinstateDriver,
  useRejectDriver,
  useSuspendDriver,
} from "@/hooks";
import { callDeleteUserAccount } from "@ride-hailing/core";
import { formatKes, initials, shortId } from "@/lib/utils";
import { ArrowLeft, Check, Eye, FileImage, Trash2 } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/drivers/$id")({
  component: DriverDetailPage,
});

function DriverDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const detailQuery = useAdminDriverDetail(id);
  const ridesQuery = useAdminDriverRides(id);
  const approveDriver = useApproveDriver();
  const rejectDriver = useRejectDriver();
  const suspendDriver = useSuspendDriver();
  const reinstateDriver = useReinstateDriver();
  const toast = useToast();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{ label: string; storagePath: string | null } | null>(null);

  const driver = detailQuery.data ?? null;

  const rides = ridesQuery.data ?? [];

  const isLoading = detailQuery.isLoading || ridesQuery.isLoading;
  const isError = detailQuery.isError || ridesQuery.isError;
  const error = detailQuery.error ?? ridesQuery.error;
  const notFound = !detailQuery.isLoading && detailQuery.data === null;

  const isActionPending =
    approveDriver.isPending ||
    rejectDriver.isPending ||
    suspendDriver.isPending ||
    reinstateDriver.isPending ||
    isDeleting;

  const runAction = (mutate: () => void) => {
    mutate();
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await callDeleteUserAccount(undefined, id);
      toast.success("Driver account deleted.");
      setDeleteOpen(false);
      navigate({ to: "/drivers" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete account.");
    } finally {
      setIsDeleting(false);
    }
  };

  const driverActions = driver ? (
    <>
      {driver.approvalStatus === "pending" ? (
        <>
          <Button
            disabled={isActionPending}
            onClick={() =>
              runAction(() =>
                approveDriver.mutate(id, {
                  onSuccess: () => toast.success("Driver approved."),
                  onError: (err) => toast.error(err.message),
                })
              )
            }
          >
            <Check className="h-4 w-4 mr-2" />
            Approve
          </Button>
          <Button
            variant="outline"
            disabled={isActionPending}
            onClick={() => setRejectOpen(true)}
          >
            Reject
          </Button>
        </>
      ) : driver.approvalStatus === "suspended" ? (
        <Button
          variant="outline"
          disabled={isActionPending}
          onClick={() =>
            runAction(() =>
              reinstateDriver.mutate(id, {
                onSuccess: () => toast.success("Driver reinstated."),
                onError: (err) => toast.error(err.message),
              })
            )
          }
        >
          Reinstate
        </Button>
      ) : (
        <Button
          variant="outline"
          disabled={isActionPending}
          onClick={() => setSuspendOpen(true)}
        >
          Suspend
        </Button>
      )}
    </>
  ) : null;

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title={driver?.name ?? "Driver"}
        description="Driver profile, documents, and earnings"
        actions={
          <>
            <Link to="/drivers">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            {driverActions}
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

      <PromptDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title="Reject application"
        description="Provide a reason the driver will see so they can fix issues and resubmit."
        label="Rejection reason"
        confirmLabel="Reject"
        loading={rejectDriver.isPending}
        onSubmit={(reason) =>
          rejectDriver.mutate(
            { driverId: id, reason: reason || "Application rejected by admin." },
            {
              onSuccess: () => {
                setRejectOpen(false);
                toast.success("Application rejected.");
              },
              onError: (err) => toast.error(err.message),
            }
          )
        }
      />
      <ConfirmDialog
        open={suspendOpen}
        onOpenChange={setSuspendOpen}
        title="Suspend driver?"
        description="This driver will be taken offline and cannot accept rides until reinstated."
        confirmLabel="Suspend"
        destructive
        loading={suspendDriver.isPending}
        onConfirm={() =>
          suspendDriver.mutate(id, {
            onSuccess: () => {
              setSuspendOpen(false);
              toast.success("Driver suspended.");
            },
            onError: (err) => toast.error(err.message),
          })
        }
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete driver account?"
        description="This will permanently delete the driver's account and all associated data. This action cannot be undone."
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
        emptyMessage="Driver not found."
      >
        {driver ? (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              <Card>
                <CardHeader>
                  <CardTitle>Personal info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-14 w-14">
                      <AvatarFallback className="text-lg bg-primary/10 text-primary">
                        {initials(driver.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{driver.name}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        <Badge variant={statusBadgeVariant(driver.status)}>
                          {driver.status}
                        </Badge>
                        {driver.approvalStatus === "pending" ? (
                          <Badge variant={statusBadgeVariant("pending")}>
                            pending approval
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <dl className="text-sm space-y-2">
                    <div className="flex justify-between">
                      <dt className="text-[#475569] dark:text-muted-foreground">
                        Phone
                      </dt>
                      <dd>{driver.phone}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#475569] dark:text-muted-foreground">
                        Email
                      </dt>
                      <dd>{driver.email}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#475569] dark:text-muted-foreground">
                        Rating
                      </dt>
                      <dd>{driver.rating.toFixed(1)}</dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Vehicle</CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  <p className="font-medium">{driver.vehicle}</p>
                  <p className="text-[#475569] dark:text-muted-foreground">
                    City: {driver.city}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Earnings</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">
                    {formatKes(driver.earningsKes)}
                  </p>
                  <p className="text-sm text-[#475569] dark:text-muted-foreground mt-1">
                    {driver.totalTrips.toLocaleString()} total trips
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Documents</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3">
                  {driver.documents.map((doc) => (
                    <button
                      key={doc.label}
                      disabled={!doc.uploaded}
                      onClick={() => setPreviewDoc({ label: doc.label, storagePath: doc.storagePath })}
                      className="h-28 rounded-xl border bg-[#F8FAFC] dark:bg-muted/30 flex flex-col items-center justify-center text-xs text-[#475569] dark:text-muted-foreground gap-1 hover:border-blue-400 dark:hover:border-blue-500 transition-colors disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:border-border"
                    >
                      {doc.uploaded ? (
                        <>
                          <FileImage className="h-6 w-6 text-blue-500" />
                          <Eye className="h-3 w-3" />
                          <span className="text-[10px]">Click to preview</span>
                        </>
                      ) : (
                        <>
                          <FileImage className="h-6 w-6 text-gray-300 dark:text-gray-600" />
                          <span>Not uploaded</span>
                        </>
                      )}
                      <span className="text-xs font-medium">{doc.label}</span>
                    </button>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent rides</CardTitle>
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
                          <th className="text-left p-3 font-medium text-[#111827] dark:text-muted-foreground">
                            Ride
                          </th>
                          <th className="text-left p-3 font-medium text-[#111827] dark:text-muted-foreground">
                            Rider
                          </th>
                          <th className="text-left p-3 font-medium text-[#111827] dark:text-muted-foreground">
                            Fare
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {rides.map((r) => (
                          <tr key={r.id} className="border-b last:border-0">
                            <td className="p-3 font-mono text-xs">
                              <Link
                                to="/rides/$id"
                                params={{ id: r.id }}
                                className="hover:underline"
                              >
                                {shortId(r.id)}
                              </Link>
                            </td>
                            <td className="p-3">{r.rider}</td>
                            <td className="p-3">{formatKes(r.fareKes)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : null}
      </QueryState>

      <DocumentPreviewModal
        label={previewDoc?.label ?? ""}
        storagePath={previewDoc?.storagePath ?? null}
        open={previewDoc !== null}
        onClose={() => setPreviewDoc(null)}
      />
    </>
  );
}
