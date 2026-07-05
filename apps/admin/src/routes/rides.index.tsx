import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useAdminRides } from "@/hooks";
import { downloadCsv } from "@/lib/export-csv";
import type { AdminRideListItem } from "@/lib/api/mappers";
import { formatKes, shortId } from "@/lib/utils";
import { tableRowHover } from "@/lib/contrast-classes";
import { Search } from "lucide-react";

export const Route = createFileRoute("/rides/")({
  component: RidesPage,
});

const STATUS = ["all", "requested", "in_progress", "completed", "cancelled"] as const;

const IN_PROGRESS_STATUSES = new Set([
  "matched",
  "accepted",
  "arriving",
  "in_progress",
]);

function exportRidesToCsv(rides: AdminRideListItem[]) {
  const date = new Date().toISOString().slice(0, 10);
  downloadCsv(
    `rides-export-${date}.csv`,
    [
      "Ride ID",
      "Rider",
      "Driver",
      "Pickup",
      "Destination",
      "Status",
      "Fare (KES)",
      "Distance (km)",
      "Tier",
      "Created",
    ],
    rides.map((r) => [
      r.id,
      r.rider,
      r.driver,
      r.pickup,
      r.dropoff,
      r.status,
      String(r.fareKes),
      r.distanceKm.toFixed(1),
      r.tier,
      r.createdAt,
    ])
  );
}

function RidesPage() {
  const [status, setStatus] = useState<(typeof STATUS)[number]>("all");
  const [search, setSearch] = useState("");
  const ridesQuery = useAdminRides();

  const source = ridesQuery.data ?? [];

  const filtered = source.filter((r) => {
    const matchStatus =
      status === "all" ||
      (status === "in_progress"
        ? IN_PROGRESS_STATUSES.has(r.status)
        : r.status === status);
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      r.id.includes(q) ||
      r.rider.toLowerCase().includes(q) ||
      r.driver.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Rides"
        description="Trip history, monitoring, and status filters"
        actions={
          <>
            <Link to="/rides/active">
              <Button variant="outline">Live tracking</Button>
            </Link>
            <Button
              variant="outline"
              disabled={filtered.length === 0}
              onClick={() => exportRidesToCsv(filtered)}
            >
              Export
            </Button>
          </>
        }
      />

      <div className="flex flex-col lg:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-muted-foreground" />
          <Input
            placeholder="Search rides…"
            className="pl-9 bg-[#F8FAFC] dark:bg-background"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUS.map((s) => (
            <Button
              key={s}
              size="sm"
              variant={status === s ? "default" : "outline"}
              onClick={() => setStatus(s)}
              className="capitalize"
            >
              {s.replace("_", " ")}
            </Button>
          ))}
        </div>
      </div>

      <Card className="overflow-hidden">
        <QueryState
          isLoading={ridesQuery.isLoading}
          isError={ridesQuery.isError}
          error={ridesQuery.error}
          onRetry={() => ridesQuery.refetch()}
          isEmpty={filtered.length === 0}
          emptyMessage="No rides match your filters."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-[#F8FAFC] dark:bg-muted">
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Ride ID</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Rider</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Driver</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Pickup</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Destination</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Status</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Fare</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Distance</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className={tableRowHover}>
                    <td className="p-4 font-mono text-xs">{shortId(r.id)}</td>
                    <td className="p-4">{r.rider}</td>
                    <td className="p-4">{r.driver}</td>
                    <td className="p-4 max-w-[160px] truncate">{r.pickup}</td>
                    <td className="p-4 max-w-[160px] truncate">{r.dropoff}</td>
                    <td className="p-4">
                      <Badge variant={statusBadgeVariant(r.status)}>
                        {r.status.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="p-4">{formatKes(r.fareKes)}</td>
                    <td className="p-4">{r.distanceKm.toFixed(1)} km</td>
                    <td className="p-4">
                      <Link to="/rides/$id" params={{ id: r.id }}>
                        <Button variant="outline" size="sm">View</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </QueryState>
      </Card>
    </>
  );
}
