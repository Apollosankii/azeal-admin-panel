import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { DocumentPreviewModal } from "@/components/shared/DocumentPreviewModal";
import { PageHeader } from "@/components/shared/PageHeader";
import { PromptDialog } from "@/components/shared/PromptDialog";
import { QueryState } from "@/components/shared/QueryState";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useAdminPendingDrivers,
  useApproveDriver,
  useRejectDriver,
} from "@/hooks";
import type { AdminPendingDriver } from "@/lib/api";
import { ArrowLeft, Eye, FileImage } from "lucide-react";

export const Route = createFileRoute("/drivers/pending")({
  component: PendingDriversPage,
});

function PendingDriversPage() {
  const toast = useToast();
  const pendingQuery = useAdminPendingDrivers();
  const approveDriver = useApproveDriver();
  const rejectDriver = useRejectDriver();
  const [rejectDriverId, setRejectDriverId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ label: string; storagePath: string | null; driverName: string } | null>(null);

  const pending = pendingQuery.data ?? [];
  const isBusy = approveDriver.isPending || rejectDriver.isPending;

  const handleApprove = (driverId: string) => {
    approveDriver.mutate(driverId, {
      onSuccess: () => toast.success("Driver approved."),
      onError: (err) => toast.error(err.message),
    });
  };

  const handleReject = (reason: string) => {
    if (!rejectDriverId) return;
    rejectDriver.mutate(
      { driverId: rejectDriverId, reason: reason || "Application rejected by admin." },
      {
        onSuccess: () => {
          setRejectDriverId(null);
          toast.success("Application rejected.");
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Pending drivers"
        description="Review applications and verification documents"
        actions={
          <Link to="/drivers">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              All drivers
            </Button>
          </Link>
        }
      />

      <PromptDialog
        open={rejectDriverId !== null}
        onOpenChange={(open) => !open && setRejectDriverId(null)}
        title="Reject application"
        description="Provide a reason the driver will see so they can fix issues and resubmit."
        label="Rejection reason"
        placeholder="e.g. Insurance document expired"
        confirmLabel="Reject"
        loading={rejectDriver.isPending}
        onSubmit={handleReject}
      />

      <QueryState
        isLoading={pendingQuery.isLoading}
        isError={pendingQuery.isError}
        error={pendingQuery.error}
        onRetry={() => pendingQuery.refetch()}
        isEmpty={pending.length === 0}
        emptyMessage="No pending applications."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pending.map((driver) => (
            <Card key={driver.id}>
              <CardHeader>
                <CardTitle>{driver.name}</CardTitle>
                <p className="text-sm text-[#475569] dark:text-muted-foreground">
                  {driver.phone}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm">
                  {driver.vehicle} · {driver.city}
                </p>
                <p className="text-xs text-[#475569] dark:text-muted-foreground">
                  Applied {driver.joined}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {driver.documents.map((doc) => (
                    <button
                      key={doc.label}
                      disabled={!doc.storagePath?.trim()}
                      onClick={() =>
                        setPreviewDoc({
                          label: doc.label,
                          storagePath: doc.storagePath,
                          driverName: driver.name,
                        })
                      }
                      className="h-16 rounded-lg border bg-[#F8FAFC] dark:bg-muted/30 flex flex-col items-center justify-center text-xs text-[#475569] dark:text-muted-foreground gap-0.5 hover:border-blue-400 dark:hover:border-blue-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-border"
                    >
                      {doc.storagePath?.trim() ? (
                        <>
                          <Eye className="h-4 w-4 text-blue-500" />
                          <span className="text-[10px] leading-tight">{doc.label}</span>
                        </>
                      ) : (
                        <>
                          <FileImage className="h-4 w-4 text-gray-300 dark:text-gray-600" />
                          <span className="text-[10px] leading-tight">{doc.label}</span>
                        </>
                      )}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    disabled={isBusy}
                    onClick={() => handleApprove(driver.id)}
                  >
                    {approveDriver.isPending ? "Approving…" : "Approve"}
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    disabled={isBusy}
                    onClick={() => setRejectDriverId(driver.id)}
                  >
                    Reject
                  </Button>
                  <Link to="/drivers/$id" params={{ id: driver.id }}>
                    <Button variant="outline" size="sm">
                      Details
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </QueryState>

      <DocumentPreviewModal
        label={previewDoc ? `${previewDoc.label} — ${previewDoc.driverName}` : ""}
        storagePath={previewDoc?.storagePath ?? null}
        open={previewDoc !== null}
        onClose={() => setPreviewDoc(null)}
      />
    </>
  );
}
