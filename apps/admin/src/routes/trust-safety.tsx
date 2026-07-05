import { createFileRoute, Link } from "@tanstack/react-router";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAdminSafetyIncidents } from "@/hooks";
import { shortId } from "@/lib/utils";
import { ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/trust-safety")({
  component: TrustSafetyPage,
});

function TrustSafetyPage() {
  const incidentsQuery = useAdminSafetyIncidents();
  const incidents = incidentsQuery.data ?? [];

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Trust & Safety"
        description="SOS and safety incidents from active trips"
        actions={
          <Badge variant="outline" className="gap-1">
            <ShieldAlert className="h-3.5 w-3.5" />
            {incidents.length} incidents
          </Badge>
        }
      />

      <QueryState
        isLoading={incidentsQuery.isLoading}
        isError={incidentsQuery.isError}
        error={incidentsQuery.error}
        onRetry={() => incidentsQuery.refetch()}
        isEmpty={incidents.length === 0}
        emptyMessage="No safety incidents recorded."
      >
        <div className="space-y-3">
          {incidents.map((incident) => (
            <Card key={incident.id}>
              <CardContent className="p-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={incident.incident_type === "sos" ? "destructive" : "secondary"}>
                      {incident.incident_type}
                    </Badge>
                    <span className="text-xs text-muted-foreground font-mono">
                      {shortId(incident.id)}
                    </span>
                  </div>
                  <p className="text-sm">
                    Ride {shortId(incident.ride_id)} · Rider {incident.rider_name ?? "—"} · Driver{" "}
                    {incident.driver_name ?? "—"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(incident.created_at).toLocaleString()}
                    {incident.lat != null && incident.lng != null
                      ? ` · ${incident.lat.toFixed(5)}, ${incident.lng.toFixed(5)}`
                      : ""}
                  </p>
                </div>
                <Link to="/rides/$id" params={{ id: incident.ride_id }}>
                  <Button size="sm" variant="outline">
                    Open ride
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </QueryState>
    </>
  );
}
