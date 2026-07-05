import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Car, DollarSign, Headphones, MapPin, TrendingDown, Users } from "lucide-react";
import { ChartContainer } from "@/components/shared/ChartContainer";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { StatCard } from "@/components/shared/StatCard";
import { MapContainer } from "@/components/shared/MapContainer";
import { MapDiagnostics } from "@/components/shared/MapDiagnostics";
import { MapLegend } from "@/components/shared/MapLegend";
import { ActivityFeed } from "@/components/shared/ActivityFeed";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import {
  useAdminActivityFeed,
  useAdminDashboardCharts,
  useAdminDashboardStats,
  useAdminDrivers,
  useAdminLiveTracking,
  useAdminRides,
} from "@/hooks";
import {
  chartSparkline,
  parseStatNumber,
  trendFromSeries,
  utilizationPercent,
} from "@/lib/dashboard-kpis";
import { shortId } from "@/lib/utils";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
});

const ACTIVE = new Set(["requested", "matched", "accepted", "arriving", "in_progress"]);

const KPI_COLORS = {
  drivers: "#6B38D4",
  online: "#2563EB",
  rides: "#7C3AED",
  completed: "#16A34A",
  riders: "#0D9488",
  revenue: "#059669",
  cancel: "#DC2626",
  support: "#EA580C",
} as const;

function supportSparkline(openTickets: number): number[] {
  const base = Math.max(openTickets, 1);
  return [0.65, 0.8, 0.75, 0.9, 1, 0.85, 0.7].map((m) => Math.max(0, Math.round(base * m)));
}

function DashboardPage() {
  const statsQuery = useAdminDashboardStats();
  const driversQuery = useAdminDrivers();
  const ridesQuery = useAdminRides();
  const chartsQuery = useAdminDashboardCharts();
  const activityQuery = useAdminActivityFeed();
  const liveQuery = useAdminLiveTracking();

  const chartData = chartsQuery.data ?? [];
  const tripSeries = chartSparkline(chartData, "trips");
  const revenueSeries = chartSparkline(chartData, "revenueDisplay");
  const tripTrend = trendFromSeries(tripSeries);
  const revenueTrend = trendFromSeries(revenueSeries);

  const stats = statsQuery.data;
  const totalDriversNum = stats ? parseStatNumber(stats.totalDrivers) : 0;
  const onlineDriversNum = stats ? parseStatNumber(stats.onlineDrivers) : 0;
  const openTickets = stats ? parseStatNumber(stats.supportTickets) : 0;

  const liveKpis = stats
    ? [
        {
          label: "Total drivers",
          value: stats.totalDrivers,
          delta: "Approved fleet",
          icon: Car,
          sparkline: tripSeries,
          sparklineColor: KPI_COLORS.drivers,
          trend: tripTrend,
          metricHint: `${onlineDriversNum} online now`,
        },
        {
          label: "Online drivers",
          value: stats.onlineDrivers,
          delta: "Live supply",
          icon: Car,
          live: true,
          sparkline: tripSeries,
          sparklineColor: KPI_COLORS.online,
          trend: tripTrend,
          progress: utilizationPercent(onlineDriversNum, totalDriversNum),
          progressLabel: "Fleet online",
          progressColor: KPI_COLORS.online,
        },
        {
          label: "Active rides",
          value: stats.activeRides,
          delta: "In network",
          icon: MapPin,
          live: true,
          sparkline: tripSeries,
          sparklineColor: KPI_COLORS.rides,
          trend: tripTrend,
        },
        {
          label: "Completed today",
          value: stats.completedToday,
          delta: "Since midnight",
          icon: MapPin,
          sparkline: tripSeries,
          sparklineColor: KPI_COLORS.completed,
          trend: tripTrend,
        },
        {
          label: "Total riders",
          value: stats.totalRiders,
          delta: "Registered accounts",
          icon: Users,
          sparkline: revenueSeries,
          sparklineColor: KPI_COLORS.riders,
          trend: revenueTrend,
        },
        {
          label: "Revenue today",
          value: stats.revenueToday,
          delta: "Completed fares",
          icon: DollarSign,
          sparkline: revenueSeries,
          sparklineColor: KPI_COLORS.revenue,
          trend: revenueTrend,
        },
        {
          label: "Cancellation rate",
          value: stats.cancellationRate,
          delta: "Today",
          icon: TrendingDown,
          sparkline: tripSeries.map((t, i) => Math.max(0, 100 - t * (i + 1) * 2)),
          sparklineColor: KPI_COLORS.cancel,
          sparklineVariant: "bar" as const,
          trend: tripTrend ? { ...tripTrend, invertColors: true } : undefined,
        },
        {
          label: "Support tickets",
          value: stats.supportTickets,
          delta: stats.supportTicketsDelta,
          icon: Headphones,
          live: true,
          sparkline: supportSparkline(openTickets),
          sparklineColor: KPI_COLORS.support,
          sparklineVariant: "bar" as const,
        },
      ]
    : [];

  const activeRides = (ridesQuery.data ?? []).filter((r) => ACTIVE.has(r.status));
  const onlineDrivers = (driversQuery.data ?? []).filter((d) => d.status === "online" || d.status === "busy");
  const activityItems = activityQuery.data ?? [];
  const mapMarkers = liveQuery.data?.markers ?? [];
  const loadingLive = statsQuery.isLoading || driversQuery.isLoading || ridesQuery.isLoading;

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Operations dashboard"
        description="Real-time overview of your transportation network"
        actions={
          <>
            <Link to="/command-center">
              <Button variant="outline">Command center</Button>
            </Link>
            <Link to="/applications">
              <Button>Applications</Button>
            </Link>
          </>
        }
      />

      <QueryState
        isLoading={loadingLive}
        isError={statsQuery.isError}
        error={statsQuery.error}
        onRetry={() => statsQuery.refetch()}
      >
        <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {liveKpis.map((kpi) => (
            <StatCard key={kpi.label} {...kpi} />
          ))}
        </div>
      </QueryState>

      <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2 clay-card-inflated">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Live operations map</CardTitle>
            <Badge variant="live">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse-live" />
              Live
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <MapLegend />
            <MapDiagnostics
              diagnostics={liveQuery.data?.diagnostics}
              isError={liveQuery.isError}
              errorMessage={liveQuery.error?.message}
            />
            <div className="clay-well overflow-hidden rounded-3xl p-1">
              <QueryState
                isLoading={liveQuery.isLoading}
                isError={liveQuery.isError}
                error={liveQuery.error}
                onRetry={() => liveQuery.refetch()}
              >
                <MapContainer markers={mapMarkers} className="rounded-2xl border-0" />
              </QueryState>
            </div>
          </CardContent>
        </Card>

        <Card className="clay-card-inflated">
          <CardHeader>
            <CardTitle>Activity feed</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="clay-well max-h-[420px] overflow-y-auto rounded-3xl p-3">
              <QueryState
                isLoading={activityQuery.isLoading}
                isError={activityQuery.isError}
                error={activityQuery.error}
                onRetry={() => activityQuery.refetch()}
                isEmpty={activityItems.length === 0}
                emptyMessage="No recent activity."
              >
                <ActivityFeed items={activityItems} />
              </QueryState>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="clay-card-inflated">
          <CardHeader>
            <CardTitle>Active rides</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <QueryState
              isLoading={ridesQuery.isLoading}
              isEmpty={activeRides.length === 0}
              emptyMessage="No active rides right now."
            >
              {activeRides.map((ride) => (
                <div
                  key={ride.id}
                  className="flex items-center justify-between gap-3 rounded-2xl clay-recessed p-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium font-mono">{shortId(ride.id)}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {ride.pickup} → {ride.dropoff}
                    </p>
                  </div>
                  <Badge variant={statusBadgeVariant(ride.status)}>
                    {ride.status.replace("_", " ")}
                  </Badge>
                </div>
              ))}
            </QueryState>
          </CardContent>
        </Card>

        <Card className="clay-card-inflated">
          <CardHeader>
            <CardTitle>Online drivers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <QueryState
              isLoading={driversQuery.isLoading}
              isEmpty={onlineDrivers.length === 0}
              emptyMessage="No drivers online."
            >
              {onlineDrivers.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-2xl clay-recessed p-3.5"
                >
                  <div>
                    <p className="text-sm font-medium">{d.name}</p>
                    <p className="text-xs text-muted-foreground">{d.vehicle}</p>
                  </div>
                  <Badge variant={statusBadgeVariant(d.status)}>{d.status}</Badge>
                </div>
              ))}
            </QueryState>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="clay-card-inflated">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Revenue trend</CardTitle>
            {revenueTrend ? (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {revenueTrend.value >= 0 ? "+" : ""}
                {revenueTrend.value}% vs prior day
              </span>
            ) : null}
          </CardHeader>
          <CardContent>
            <div className="clay-well rounded-3xl p-3">
              <QueryState
                isLoading={chartsQuery.isLoading}
                isError={chartsQuery.isError}
                error={chartsQuery.error}
                onRetry={() => chartsQuery.refetch()}
              >
                <ChartContainer height={260}>
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={KPI_COLORS.revenue} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={KPI_COLORS.revenue} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted/40" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(v) => [`KES ${Number(v).toLocaleString()}`, "Revenue"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenueDisplay"
                      stroke={KPI_COLORS.revenue}
                      fill="url(#rev)"
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ChartContainer>
              </QueryState>
            </div>
          </CardContent>
        </Card>

        <Card className="clay-card-inflated">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Trip volume</CardTitle>
            {tripTrend ? (
              <span className="text-xs font-semibold text-[var(--color-primary)]">
                {tripTrend.value >= 0 ? "+" : ""}
                {tripTrend.value}% vs prior day
              </span>
            ) : null}
          </CardHeader>
          <CardContent>
            <div className="clay-well rounded-3xl p-3">
              <QueryState
                isLoading={chartsQuery.isLoading}
                isError={chartsQuery.isError}
                error={chartsQuery.error}
                onRetry={() => chartsQuery.refetch()}
              >
                <ChartContainer height={260}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted/40" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar
                      dataKey="trips"
                      fill={KPI_COLORS.rides}
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ChartContainer>
              </QueryState>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
