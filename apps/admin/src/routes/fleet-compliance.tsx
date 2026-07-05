import { createFileRoute, Link } from "@tanstack/react-router";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAdminComplianceExpiring } from "@/hooks";
import { AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/fleet-compliance")({
  component: FleetCompliancePage,
});

function FleetCompliancePage() {
  const complianceQuery = useAdminComplianceExpiring();
  const drivers = complianceQuery.data ?? [];

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Fleet & compliance"
        description="Drivers with license or insurance expiring within 30 days"
        actions={
          <Link to="/applications">
            <Button variant="outline">Applications</Button>
          </Link>
        }
      />

      <QueryState
        isLoading={complianceQuery.isLoading}
        isError={complianceQuery.isError}
        error={complianceQuery.error}
        onRetry={() => complianceQuery.refetch()}
        isEmpty={drivers.length === 0}
        emptyMessage="No compliance expirations in the next 30 days."
      >
        <div className="space-y-3">
          {drivers.map((driver) => (
            <Card key={driver.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  {driver.name}
                  <Badge variant="outline">{driver.vehicle}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <p>{driver.city} · {driver.phone}</p>
                <Link to="/drivers/$id" params={{ id: driver.id }} className="text-primary text-xs mt-2 inline-block">
                  View driver profile
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </QueryState>
    </>
  );
}
