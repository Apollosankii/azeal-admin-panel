import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { useAdminDrivers } from "@/hooks";
import { formatKes, initials } from "@/lib/utils";
import { tableRowHover } from "@/lib/contrast-classes";
import { Search } from "lucide-react";

export const Route = createFileRoute("/drivers/")({
  component: DriversPage,
});

const TABS = ["all", "online", "offline", "busy", "suspended"] as const;

function DriversPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const [search, setSearch] = useState("");
  const driversQuery = useAdminDrivers();

  const source = driversQuery.data ?? [];

  const filtered = source.filter((d) => {
    const matchTab = tab === "all" || d.status === tab;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.phone.includes(q) ||
      d.vehicle.toLowerCase().includes(q);
    return matchTab && matchSearch;
  });

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Drivers"
        description="Fleet operators — status, earnings, and vehicle assignment"
        actions={
          <Link to="/drivers/pending">
            <Button variant="outline">Pending approval</Button>
          </Link>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-muted-foreground" />
          <Input
            placeholder="Search drivers…"
            className="pl-9 bg-[#F8FAFC] dark:bg-background"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Button
              key={t}
              size="sm"
              variant={tab === t ? "default" : "outline"}
              onClick={() => setTab(t)}
              className="capitalize"
            >
              {t}
            </Button>
          ))}
        </div>
      </div>

      <Card className="overflow-hidden">
        <QueryState
          isLoading={driversQuery.isLoading}
          isError={driversQuery.isError}
          error={driversQuery.error}
          onRetry={() => driversQuery.refetch()}
          isEmpty={filtered.length === 0}
          emptyMessage="No drivers match your filters."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-[#F8FAFC] dark:bg-muted">
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Driver</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Contact</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Status</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Rating</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Trips</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Earnings</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Vehicle</th>
                  <th className="text-left p-4 font-medium text-[#111827] dark:text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr key={d.id} className={tableRowHover}>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {initials(d.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{d.name}</span>
                      </div>
                    </td>
                    <td className="p-4 text-[#475569] dark:text-muted-foreground">
                      <div>{d.phone}</div>
                      {d.email !== "—" ? <div className="text-xs">{d.email}</div> : null}
                    </td>
                    <td className="p-4">
                      <Badge variant={statusBadgeVariant(d.status)}>{d.status}</Badge>
                    </td>
                    <td className="p-4">{d.rating.toFixed(1)}</td>
                    <td className="p-4">
                      {d.totalTrips > 0 ? d.totalTrips.toLocaleString() : "—"}
                    </td>
                    <td className="p-4">
                      {d.earningsKes > 0 ? formatKes(d.earningsKes) : "—"}
                    </td>
                    <td className="p-4">{d.vehicle}</td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        <Link to="/drivers/$id" params={{ id: d.id }}>
                          <Button variant="outline" size="sm">View</Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const tel = d.phone.replace(/[\s-]/g, "");
                            window.open(`tel:${tel}`, "_blank");
                          }}
                        >
                          Contact
                        </Button>
                      </div>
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
