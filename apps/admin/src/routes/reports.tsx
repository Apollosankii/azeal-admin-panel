import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { ChartContainer } from "@/components/shared/ChartContainer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import { useDriverEfficiency, useCustomerGrowth } from "@/hooks";
import { fetchDashboardCharts } from "@/lib/api";
import { adminChartsKeys } from "@/hooks/useAdminDashboardCharts";

const PERIODS = [
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
] as const;

export const Route = createFileRoute("/reports")({
  component: ReportsPage,
});

function ReportsPage() {
  const [days, setDays] = useState<number>(7);
  const chartsQuery = useQuery({
    queryKey: [...adminChartsKeys.revenue(), days],
    queryFn: () => fetchDashboardCharts(days),
  });
  const chartData = chartsQuery.data ?? [];

  const driverEffQuery = useDriverEfficiency();
  const customerGrowthQuery = useCustomerGrowth();

  const driverData = driverEffQuery.data;
  const growthData = customerGrowthQuery.data;

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Reports"
        description="Analytics dashboards and export tools"
        actions={
          <div className="flex items-center gap-2">
            {PERIODS.map((p) => (
              <Button
                key={p.days}
                size="sm"
                variant={days === p.days ? "default" : "outline"}
                onClick={() => setDays(p.days)}
              >
                {p.label}
              </Button>
            ))}
            <Button variant="outline" onClick={() => window.print()}>
              Export PDF
            </Button>
          </div>
        }
      />

      <QueryState
        isLoading={chartsQuery.isLoading}
        isError={chartsQuery.isError}
        error={chartsQuery.error}
        onRetry={() => chartsQuery.refetch()}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Revenue report</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer height={280}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(v) => [
                      `KES ${Number(v).toLocaleString()}`,
                      "Revenue",
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenueDisplay"
                    stroke="hsl(221 83% 53%)"
                    strokeWidth={2}
                  />
                </LineChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Trip performance</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer height={280}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="trips" fill="hsl(142 76% 36%)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Driver efficiency</CardTitle>
            </CardHeader>
            <CardContent>
              <QueryState
                isLoading={driverEffQuery.isLoading}
                isError={driverEffQuery.isError}
                error={driverEffQuery.error}
                onRetry={() => driverEffQuery.refetch()}
              >
                {driverData ? (
                  <div className="space-y-4">
                    <div className="flex gap-6 text-sm">
                      <div>
                        <span className="text-muted-foreground">Total drivers: </span>
                        <span className="font-semibold">{driverData.totalDrivers}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Avg rating: </span>
                        <span className="font-semibold">{driverData.avgRating.toFixed(2)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Avg trips/driver: </span>
                        <span className="font-semibold">{driverData.avgTripsPerDriver}</span>
                      </div>
                    </div>
                    {driverData.topDrivers.length > 0 ? (
                      <ChartContainer height={200}>
                        <BarChart
                          data={driverData.topDrivers.map((d) => ({
                            name: d.name.length > 12 ? d.name.slice(0, 12) + "..." : d.name,
                            trips: d.trips,
                            rating: Number(d.rating.toFixed(1)),
                          }))}
                          layout="vertical"
                          margin={{ left: 80, right: 20, top: 5, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                          <XAxis type="number" tick={{ fontSize: 11 }} />
                          <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={75} />
                          <Tooltip
                            formatter={(v, name) => [
                              name === "trips" ? `${v} trips` : `${v}`,
                              name === "trips" ? "Completed" : "Avg rating",
                            ]}
                          />
                          <Bar dataKey="trips" fill="hsl(221 83% 53%)" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ChartContainer>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No completed trips yet.
                      </p>
                    )}
                  </div>
                ) : null}
              </QueryState>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Customer growth</CardTitle>
            </CardHeader>
            <CardContent>
              <QueryState
                isLoading={customerGrowthQuery.isLoading}
                isError={customerGrowthQuery.isError}
                error={customerGrowthQuery.error}
                onRetry={() => customerGrowthQuery.refetch()}
              >
                {growthData ? (
                  <div className="space-y-4">
                    <div className="text-sm">
                      <span className="text-muted-foreground">Total riders: </span>
                      <span className="font-semibold">{growthData.total}</span>
                    </div>
                    {growthData.daily.length > 0 ? (
                      <ChartContainer height={200}>
                        <LineChart data={growthData.daily}>
                          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Line
                            type="monotone"
                            dataKey="count"
                            stroke="hsl(142 76% 36%)"
                            strokeWidth={2}
                            dot={false}
                          />
                        </LineChart>
                      </ChartContainer>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No rider sign-ups in the last 30 days.
                      </p>
                    )}
                  </div>
                ) : null}
              </QueryState>
            </CardContent>
          </Card>
        </div>
      </QueryState>
    </>
  );
}
