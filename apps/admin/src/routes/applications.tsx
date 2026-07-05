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
import { Badge } from "@/components/ui/badge";
import {
  useAdminDriverApplications,
  useApproveDriver,
  useRejectDriver,
  useRequestDriverChanges,
} from "@/hooks";
import type { AdminPendingDriver } from "@/lib/api";
import { Check, Eye, FileImage, MessageSquareWarning } from "lucide-react";

export const Route = createFileRoute("/applications")({
  component: ApplicationsPage,
});

function ApplicationsPage() {
  const toast = useToast();
  const appsQuery = useAdminDriverApplications();
  const approveDriver = useApproveDriver();
  const rejectDriver = useRejectDriver();
  const requestChanges = useRequestDriverChanges();
  const [rejectDriverId, setRejectDriverId] = useState<string | null>(null);
  const [changesDriverId, setChangesDriverId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    label: string;
    storagePath: string | null;
    driverName: string;
  } | null>(null);

  const applications = appsQuery.data ?? [];
  const pending = applications.filter((a) => a.approvalStatus === "pending");
  const needsInfo = applications.filter((a) => a.approvalStatus === "needs_info");
  const isBusy = approveDriver.isPending || rejectDriver.isPending || requestChanges.isPending;

  const handleApprove = (driverId: string) => {
    approveDriver.mutate(driverId, {
      onSuccess: () => toast.success("Driver approved."),
      onError: (err) => toast.error(err.message),
    });
  };

  const handleReject = (reason: string) => {
    if (!rejectDriverId) return;
    rejectDriver.mutate(
      { driverId: rejectDriverId, reason: reason || "Application rejected." },
      {
        onSuccess: () => {
          setRejectDriverId(null);
          toast.success("Application rejected.");
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const handleRequestChanges = (reason: string) => {
    if (!changesDriverId) return;
    requestChanges.mutate(
      { driverId: changesDriverId, reason: reason || "Please update your documents." },
      {
        onSuccess: () => {
          setChangesDriverId(null);
          toast.success("Change request sent to driver.");
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Driver applications"
        description="Review onboarding submissions and request document updates"
        actions={
          <Link to="/fleet-compliance">
            <Button variant="outline">Compliance</Button>
          </Link>
        }
      />

      <PromptDialog
        open={rejectDriverId !== null}
        onOpenChange={(open) => !open && setRejectDriverId(null)}
        title="Reject application"
        description="Provide a reason for the driver."
        confirmLabel="Reject"
        loading={rejectDriver.isPending}
        onSubmit={handleReject}
      />

      <PromptDialog
        open={changesDriverId !== null}
        onOpenChange={(open) => !open && setChangesDriverId(null)}
        title="Request changes"
        description="Tell the driver what to fix or resubmit."
        confirmLabel="Send request"
        loading={requestChanges.isPending}
        onSubmit={handleRequestChanges}
      />

      <DocumentPreviewModal
        open={previewDoc !== null}
        onClose={() => setPreviewDoc(null)}
        label={previewDoc ? `${previewDoc.driverName} — ${previewDoc.label}` : ""}
        storagePath={previewDoc?.storagePath ?? null}
      />

      <QueryState
        isLoading={appsQuery.isLoading}
        isError={appsQuery.isError}
        error={appsQuery.error}
        onRetry={() => appsQuery.refetch()}
        isEmpty={applications.length === 0}
        emptyMessage="No applications in queue."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <PipelineColumn title="Submitted / In review" count={pending.length} items={pending} />
          <PipelineColumn title="Needs info" count={needsInfo.length} items={needsInfo} variant="warning" />
        </div>

        <div className="space-y-4">
          {applications.map((driver) => (
            <ApplicationCard
              key={driver.id}
              driver={driver}
              isBusy={isBusy}
              onApprove={() => handleApprove(driver.id)}
              onReject={() => setRejectDriverId(driver.id)}
              onRequestChanges={() => setChangesDriverId(driver.id)}
              onPreview={(label, path) =>
                setPreviewDoc({ label, storagePath: path, driverName: driver.name })
              }
            />
          ))}
        </div>
      </QueryState>
    </>
  );
}

function PipelineColumn({
  title,
  count,
  items,
  variant = "default",
}: {
  title: string;
  count: number;
  items: AdminPendingDriver[];
  variant?: "default" | "warning";
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center justify-between">
          {title}
          <Badge variant={variant === "warning" ? "secondary" : "outline"}>{count}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        {items.length === 0 ? "None" : `${items.length} application${items.length === 1 ? "" : "s"}`}
      </CardContent>
    </Card>
  );
}

function ApplicationCard({
  driver,
  isBusy,
  onApprove,
  onReject,
  onRequestChanges,
  onPreview,
}: {
  driver: AdminPendingDriver;
  isBusy: boolean;
  onApprove: () => void;
  onReject: () => void;
  onRequestChanges: () => void;
  onPreview: (label: string, path: string | null) => void;
}) {
  const docs = [
    { label: "License", path: driver.licenseUrl },
    { label: "National ID", path: driver.nationalIdUrl },
    { label: "Insurance", path: driver.insuranceUrl },
    { label: "Vehicle front", path: driver.vehicleFrontUrl },
    { label: "Vehicle back", path: driver.vehicleBackUrl },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-lg">{driver.name}</CardTitle>
          <p className="text-sm text-muted-foreground">{driver.phone ?? driver.email ?? "—"}</p>
          <Badge className="mt-2" variant={driver.approvalStatus === "needs_info" ? "secondary" : "outline"}>
            {driver.approvalStatus.replace("_", " ")}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={isBusy} onClick={onApprove}>
            <Check className="h-4 w-4 mr-1" />
            Approve
          </Button>
          <Button size="sm" variant="outline" disabled={isBusy} onClick={onRequestChanges}>
            <MessageSquareWarning className="h-4 w-4 mr-1" />
            Request changes
          </Button>
          <Button size="sm" variant="outline" disabled={isBusy} onClick={onReject}>
            Reject
          </Button>
          <Link to="/drivers/$id" params={{ id: driver.id }}>
            <Button size="sm" variant="ghost">
              Profile
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {docs.map((doc) => (
            <Button
              key={doc.label}
              size="sm"
              variant="outline"
              disabled={!doc.path}
              onClick={() => onPreview(doc.label, doc.path)}
            >
              <FileImage className="h-3.5 w-3.5 mr-1" />
              {doc.label}
              <Eye className="h-3 w-3 ml-1 opacity-60" />
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
