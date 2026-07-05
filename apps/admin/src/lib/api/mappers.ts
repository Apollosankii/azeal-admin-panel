import type {
  AdminActivityRow,
  AdminChartDay,
  AdminDriverDetailRow,
  AdminLiveDriverRow,
  AdminLiveRideRow,
  AdminPaymentSummary,
  AdminPromotionRow,
  AdminRideEventRow,
  AdminRideRow,
  AdminDashboardStats,
  AdminSupportTicketRow,
  AdminTransactionRow,
  AdminVehicleRow,
  DriverProfileRow,
  FareConfig,
  UpdateFareConfigInput,
} from "@ride-hailing/core";
import { kes } from "@ride-hailing/core";
import type { DriverProfile, SavedPlace } from "@ride-hailing/core";
import { formatKes, initials } from "@/lib/utils";
export type DriverUiStatus = "online" | "offline" | "busy" | "suspended";

export interface AdminDriverListItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: DriverUiStatus;
  rating: number;
  totalTrips: number;
  earningsKes: number;
  vehicle: string;
  city: string;
  joined: string;
}

export interface AdminRiderListItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: "active" | "suspended";
  rating: number;
  totalRides: number;
  walletKes: number;
  joined: string;
}

export interface AdminRideListItem {
  id: string;
  rider: string;
  driver: string;
  pickup: string;
  dropoff: string;
  status: string;
  fareKes: number;
  distanceKm: number;
  tier: string;
  createdAt: string;
}

export interface AdminDriverDetail extends AdminDriverListItem {
  approvalStatus: DriverProfile["status"];
  documents: Array<{
    label: string;
    uploaded: boolean;
    storagePath: string | null;
  }>;
}

export interface AdminRiderDetail extends AdminRiderListItem {
  savedPlaces: Array<{ label: string; address: string }>;
}

export interface AdminRideDetail extends AdminRideListItem {
  events: Array<{ status: string; at: string; actor: string }>;
  driverId: string | null;
  pickupLat: number;
  pickupLng: number;
  dropoffLat: number;
  dropoffLng: number;
  driverLat: number | null;
  driverLng: number | null;
  waypoints: Array<{ lat: number; lng: number; order?: number }>;
  cancellationReason: string | null;
}

export interface AdminPendingDriver {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  vehicle: string;
  city: string;
  joined: string;
  approvalStatus: string;
  hasDocuments: boolean;
  licenseUrl: string | null;
  nationalIdUrl: string | null;
  insuranceUrl: string | null;
  vehicleFrontUrl: string | null;
  vehicleBackUrl: string | null;
  documents: Array<{
    label: string;
    storagePath: string | null;
  }>;
}

export interface AdminTransactionListItem {
  id: string;
  user: string;
  type: string;
  amountKes: number;
  status: string;
  mpesaRef: string | null;
  createdAt: string;
  refundedTransactionId: string | null;
}

export interface AdminPaymentSummaryView {
  revenue7d: string;
  pendingPayouts: string;
  successRate: string;
  commission: Array<{ name: string; value: number; color: string }>;
}

export interface AdminChartPoint {
  day: string;
  revenue: number;
  trips: number;
  revenueDisplay: number;
}

export interface AdminActivityItem {
  id: string;
  type: string;
  text: string;
  time: string;
}

export interface AdminNotificationItem {
  id: string;
  title: string;
  type: string;
  read: boolean;
  time: string;
}

export interface AdminFareConfigView {
  baseFareKes: number;
  perKmKes: number;
  minFareKes: number;
  driverSharePct: number;
}

export interface AdminMapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  kind: "driver" | "pickup" | "dropoff" | "rider";
  driverStatus?: "online" | "busy";
  /** Driver car icon size tier — defaults from driverStatus when omitted. */
  driverTier?: "fleet" | "active";
}

export interface AdminLiveTrackingDiagnostics {
  driverMarkers: number;
  pickupMarkers: number;
  dropoffMarkers: number;
  riderMarkers: number;
  onlineDriverCount: number;
  onlineWithoutLocationCount: number;
}

export interface AdminLiveTrackingView {
  drivers: Array<{
    id: string;
    name: string;
    status: string;
    lat: number;
    lng: number;
  }>;
  rides: AdminRideListItem[];
  alerts: string[];
  markers: AdminMapMarker[];
  diagnostics: AdminLiveTrackingDiagnostics;
}

export interface AdminSupportTicket {
  id: string;
  displayId: string;
  subject: string;
  user: string;
  priority: string;
  status: string;
  assignee: string;
  updated: string;
  body: string | null;
}

export interface AdminVehicleListItem {
  id: string;
  plate: string;
  type: string;
  driver: string;
  status: string;
}

export interface AdminPromotionListItem {
  id: string;
  kind: AdminPromotionRow["kind"];
  name: string;
  type: string;
  status: string;
  audienceType: "all" | "rider" | "driver";
  assignmentCount: number;
  multiplier: string;
  ends: string;
  isActive: boolean;
  multiplierValue?: number;
  tripGoal?: number;
  bonusKes?: number;
  discountPct?: number | null;
  endsAt: string | null;
}

export function mapDriverRow(
  row: DriverProfileRow,
  busyDriverIds: Set<string>
): AdminDriverListItem {
  const user = row.users;
  let status: DriverUiStatus = "offline";
  if (row.status === "suspended") status = "suspended";
  else if (busyDriverIds.has(row.user_id)) status = "busy";
  else if (row.is_online) status = "online";

  const vehicleType = row.vehicle_type
    ? row.vehicle_type.charAt(0).toUpperCase() + row.vehicle_type.slice(1)
    : "—";
  const vehicle = row.vehicle_reg ? `${row.vehicle_reg} · ${vehicleType}` : "—";

  return {
    id: row.user_id,
    name: user.name ?? "Unknown driver",
    email: user.email ?? "—",
    phone: user.phone ?? "—",
    status,
    rating: row.rating ?? 0,
    totalTrips: 0,
    earningsKes: 0,
    vehicle,
    city: row.service_city ?? "—",
    joined: user.created_at?.slice(0, 10) ?? "—",
  };
}

export function mapRiderRow(
  row: {
    id: string;
    name: string | null;
    phone: string | null;
    created_at: string;
    is_suspended?: boolean;
    rider_profile: { rating: number | null; total_rides: number } | null;
    wallet_balance_kes: number;
  },
  suspended = row.is_suspended ?? false
): AdminRiderListItem {
  return {
    id: row.id,
    name: row.name ?? "Unknown rider",
    email: "—",
    phone: row.phone ?? "—",
    status: suspended ? "suspended" : "active",
    rating: row.rider_profile?.rating ?? 0,
    totalRides: row.rider_profile?.total_rides ?? 0,
    walletKes: row.wallet_balance_kes,
    joined: row.created_at?.slice(0, 10) ?? "—",
  };
}

export function mapRideRow(row: AdminRideRow): AdminRideListItem {
  return {
    id: row.id,
    rider: row.rider_name ?? "—",
    driver: row.driver_name ?? "—",
    pickup: row.pickup_address ?? "—",
    dropoff: row.dropoff_address ?? "—",
    status: row.status,
    fareKes: row.fare_kes,
    distanceKm: row.distance_m ? row.distance_m / 1000 : 0,
    tier: row.service_tier ?? "economy",
    createdAt: row.created_at,
  };
}

export function mapDashboardStats(stats: AdminDashboardStats) {
  const highPriority = stats.highPrioritySupportTickets;
  return {
    totalDrivers: String(stats.totalDrivers),
    onlineDrivers: String(stats.onlineDrivers),
    activeRides: String(stats.activeRides),
    completedToday: String(stats.completedToday),
    totalRiders: stats.totalRiders.toLocaleString(),
    revenueToday: formatKes(stats.revenueTodayKes),
    cancellationRate: `${stats.cancellationRatePct}%`,
    supportTickets: String(stats.openSupportTickets),
    supportTicketsDelta:
      highPriority > 0
        ? `${highPriority} high priority`
        : stats.openSupportTickets > 0
          ? "Awaiting review"
          : "No open tickets",
  };
}

export function mapDriverDetail(
  row: AdminDriverDetailRow,
  busyDriverIds: Set<string>
): AdminDriverDetail {
  const base = mapDriverRow(row, busyDriverIds);
  return {
    ...base,
    totalTrips: row.total_trips,
    earningsKes: row.earnings_kes,
    approvalStatus: row.status,
    documents: [
      { label: "License", uploaded: Boolean(row.license_url?.trim()), storagePath: row.license_url ?? null },
      { label: "National ID", uploaded: Boolean(row.national_id_url?.trim()), storagePath: row.national_id_url ?? null },
      { label: "Insurance", uploaded: Boolean(row.insurance_url?.trim()), storagePath: row.insurance_url ?? null },
      { label: "Vehicle", uploaded: Boolean(row.vehicle_front_url?.trim()), storagePath: row.vehicle_front_url ?? null },
    ],
  };
}

export function mapPendingDriver(row: DriverProfileRow): AdminPendingDriver {
  const user = row.users;
  const vehicleType = row.vehicle_type
    ? row.vehicle_type.charAt(0).toUpperCase() + row.vehicle_type.slice(1)
    : "—";
  const vehicle = row.vehicle_reg ? `${row.vehicle_reg} · ${vehicleType}` : "—";
  const hasDocuments = Boolean(
    row.license_url?.trim() ||
      row.national_id_url?.trim() ||
      row.insurance_url?.trim() ||
      row.vehicle_front_url?.trim()
  );

  return {
    id: row.user_id,
    name: user.name ?? "Unknown driver",
    phone: user.phone ?? "—",
    email: user.email ?? null,
    vehicle,
    city: row.service_city ?? "—",
    joined: user.created_at?.slice(0, 10) ?? "—",
    approvalStatus: row.status,
    hasDocuments,
    licenseUrl: row.license_url ?? null,
    nationalIdUrl: row.national_id_url ?? null,
    insuranceUrl: row.insurance_url ?? null,
    vehicleFrontUrl: row.vehicle_front_url ?? null,
    vehicleBackUrl: row.vehicle_back_url ?? null,
    documents: [
      { label: "License", storagePath: row.license_url ?? null },
      { label: "National ID", storagePath: row.national_id_url ?? null },
      { label: "Insurance", storagePath: row.insurance_url ?? null },
      { label: "Vehicle Front", storagePath: row.vehicle_front_url ?? null },
    ],
  };
}

export function mapRiderDetail(row: {
  id: string;
  name: string | null;
  phone: string | null;
  created_at: string;
  is_suspended?: boolean;
  rider_profile: { rating: number | null; total_rides: number } | null;
  wallet_balance_kes: number;
  saved_places: SavedPlace[];
}): AdminRiderDetail {
  return {
    ...mapRiderRow(row),
    savedPlaces: row.saved_places.map((place) => ({
      label: place.label || place.place_type,
      address: place.address,
    })),
  };
}

export function mapRideDetail(
  row: AdminRideRow & { events: AdminRideEventRow[] }
): AdminRideDetail {
  return {
    ...mapRideRow(row),
    events: row.events.map((event) => ({
      status: event.status,
      at: event.at,
      actor: event.actor,
    })),
    driverId: row.driver_id ?? null,
    pickupLat: Number(row.pickup_lat),
    pickupLng: Number(row.pickup_lng),
    dropoffLat: Number(row.dropoff_lat),
    dropoffLng: Number(row.dropoff_lng),
    driverLat:
      (row as { driver_lat?: number | null }).driver_lat != null
        ? Number((row as { driver_lat?: number | null }).driver_lat)
        : null,
    driverLng:
      (row as { driver_lng?: number | null }).driver_lng != null
        ? Number((row as { driver_lng?: number | null }).driver_lng)
        : null,
    waypoints: Array.isArray(row.waypoints)
      ? row.waypoints
          .map((wp, index) => ({
            lat: Number(wp.lat),
            lng: Number(wp.lng),
            order: wp.order ?? index,
          }))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      : [],
    cancellationReason: (row as { cancellation_reason?: string | null }).cancellation_reason ?? null,
  };
}

export function routePointsFromRideDetail(
  ride: AdminRideDetail
): Array<{ lat: number; lng: number }> {
  const points: google.maps.LatLngLiteral[] = [
    { lat: ride.pickupLat, lng: ride.pickupLng },
    ...ride.waypoints.map((wp) => ({ lat: wp.lat, lng: wp.lng })),
    { lat: ride.dropoffLat, lng: ride.dropoffLng },
  ];
  return points.filter(
    (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && !(p.lat === 0 && p.lng === 0)
  );
}

export function markersFromRideDetail(ride: AdminRideDetail): AdminMapMarker[] {
  const markers: AdminMapMarker[] = [
    {
      id: `pickup-${ride.id}`,
      lat: ride.pickupLat,
      lng: ride.pickupLng,
      label: ride.pickup,
      kind: "pickup",
    },
    {
      id: `dropoff-${ride.id}`,
      lat: ride.dropoffLat,
      lng: ride.dropoffLng,
      label: ride.dropoff,
      kind: "dropoff",
    },
  ];

  if (
    ride.driverLat != null &&
    ride.driverLng != null &&
    Number.isFinite(ride.driverLat) &&
    Number.isFinite(ride.driverLng) &&
    !(ride.driverLat === 0 && ride.driverLng === 0)
  ) {
    markers.push({
      id: `driver-assigned-${ride.id}`,
      lat: ride.driverLat,
      lng: ride.driverLng,
      label: ride.driver || "Assigned driver",
      kind: "driver",
      driverStatus: "busy",
      driverTier: "active",
    });
  }

  return markers;
}

function formatTimeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function mapPaymentSummary(
  summary: AdminPaymentSummary
): AdminPaymentSummaryView {
  return {
    revenue7d: formatKes(summary.revenue7dKes),
    pendingPayouts: String(summary.pendingPayouts),
    successRate: `${summary.successRatePct}%`,
    commission: [
      {
        name: "Driver share",
        value: summary.driverSharePct,
        color: "hsl(221 83% 53%)",
      },
      {
        name: "Platform",
        value: summary.platformSharePct,
        color: "hsl(215 16% 47%)",
      },
    ],
  };
}

export function mapTransactionRow(row: AdminTransactionRow): AdminTransactionListItem {
  return {
    id: row.id,
    user: row.user_name ?? "Unknown",
    type: row.type,
    amountKes: row.amount_kes,
    status: row.status,
    mpesaRef: row.mpesa_ref,
    createdAt: row.created_at,
    refundedTransactionId: row.refunded_transaction_id,
  };
}

export function mapChartData(rows: AdminChartDay[]): AdminChartPoint[] {
  return rows.map((row) => ({
    ...row,
    revenueDisplay: row.revenue / 100,
  }));
}

export function mapActivityFeed(rows: AdminActivityRow[]): AdminActivityItem[] {
  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    text: row.text,
    time: formatTimeAgo(row.at),
  }));
}

function notificationUiType(type: string): string {
  if (type.includes("driver") || type.includes("application")) return "driver";
  if (type.includes("payment") || type.includes("payout") || type.includes("wallet")) {
    return "payment";
  }
  if (type.includes("alert") || type.includes("warning")) return "alert";
  return "alert";
}

export function mapNotificationRow(row: {
  id: string;
  type: string;
  title: string;
  read_at: string | null;
  created_at: string;
}): AdminNotificationItem {
  return {
    id: row.id,
    title: row.title,
    type: notificationUiType(row.type),
    read: Boolean(row.read_at),
    time: formatTimeAgo(row.created_at),
  };
}

export function mapFareConfig(row: FareConfig): AdminFareConfigView {
  return {
    baseFareKes: row.base_fare_kes,
    perKmKes: row.per_km_kes,
    minFareKes: row.min_fare_kes,
    driverSharePct: Math.round(Number(row.driver_share_pct) * 100),
  };
}

export function toFareConfigInput(view: AdminFareConfigView): UpdateFareConfigInput {
  return {
    base_fare_kes: kes(view.baseFareKes),
    per_km_kes: kes(view.perKmKes),
    min_fare_kes: kes(view.minFareKes),
    driver_share_pct: view.driverSharePct / 100,
  };
}

export function mapLiveTracking(data: {
  drivers: AdminLiveDriverRow[];
  rides: AdminLiveRideRow[];
  alerts: string[];
  onlineDriverCount: number;
  onlineWithoutLocationCount: number;
  riderLocations: Array<{ ride_id: string; rider_id: string; lat: number; lng: number }>;
}): AdminLiveTrackingView {
  const ACTIVE = new Set(["accepted", "arriving", "in_progress"]);
  const activeRideIds = new Set(
    data.rides.filter((r) => ACTIVE.has(r.status)).map((r) => r.id)
  );

  const rides = data.rides.map(mapRideRow);
  const markers: AdminMapMarker[] = [];

  for (const driver of data.drivers) {
    const lat = Number(driver.lat);
    const lng = Number(driver.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    markers.push({
      id: `driver-${driver.id}`,
      lat,
      lng,
      label: driver.name,
      kind: "driver",
      driverStatus: driver.status,
    });
  }

  for (const ride of data.rides) {
    const pickupLat = Number(ride.pickup_lat);
    const pickupLng = Number(ride.pickup_lng);
    if (Number.isFinite(pickupLat) && Number.isFinite(pickupLng)) {
      markers.push({
        id: `pickup-${ride.id}`,
        lat: pickupLat,
        lng: pickupLng,
        label: ride.pickup_address ?? "Rider pickup",
        kind: "pickup",
      });
    }
    const dropoffLat = Number(ride.dropoff_lat);
    const dropoffLng = Number(ride.dropoff_lng);
    if (Number.isFinite(dropoffLat) && Number.isFinite(dropoffLng)) {
      markers.push({
        id: `dropoff-${ride.id}`,
        lat: dropoffLat,
        lng: dropoffLng,
        label: ride.dropoff_address ?? "Dropoff",
        kind: "dropoff",
      });
    }
  }

  for (const loc of data.riderLocations) {
    if (!activeRideIds.has(loc.ride_id)) continue;
    const lat = Number(loc.lat);
    const lng = Number(loc.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    markers.push({
      id: `rider-${loc.ride_id}`,
      lat,
      lng,
      label: "Rider (live)",
      kind: "rider",
    });
  }

  const driverMarkers = markers.filter((m) => m.kind === "driver").length;
  const pickupMarkers = markers.filter((m) => m.kind === "pickup").length;
  const dropoffMarkers = markers.filter((m) => m.kind === "dropoff").length;
  const riderMarkers = markers.filter((m) => m.kind === "rider").length;

  return {
    drivers: data.drivers.map((d) => ({
      id: d.id,
      name: d.name,
      status: d.status,
      lat: d.lat,
      lng: d.lng,
    })),
    rides,
    alerts: data.alerts,
    markers,
    diagnostics: {
      driverMarkers,
      pickupMarkers,
      dropoffMarkers,
      riderMarkers,
      onlineDriverCount: data.onlineDriverCount,
      onlineWithoutLocationCount: data.onlineWithoutLocationCount,
    },
  };
}

function formatPromotionEnds(iso: string | null): string {
  if (!iso) return "No end date";
  return new Date(iso).toLocaleDateString();
}

function mapVehicleStatus(status: AdminVehicleRow["driver_status"]): string {
  if (status === "approved") return "active";
  return status;
}

const PROMOTION_TYPE_LABELS: Record<AdminPromotionRow["kind"], string> = {
  surge: "Surge zone",
  quest: "Quest",
  coupon: "Coupon",
};

export function mapSupportTicket(row: AdminSupportTicketRow): AdminSupportTicket {
  return {
    id: row.id,
    displayId: row.id.slice(0, 8),
    subject: row.subject,
    user: row.user_name ?? "—",
    priority: row.priority,
    status: row.status,
    assignee: row.assignee_name ?? "Unassigned",
    updated: formatTimeAgo(row.updated_at),
    body: row.body,
  };
}

export function mapVehicleRow(row: AdminVehicleRow): AdminVehicleListItem {
  const type = row.vehicle_type
    ? row.vehicle_type.charAt(0).toUpperCase() + row.vehicle_type.slice(1)
    : "—";
  return {
    id: row.driver_id,
    plate: row.vehicle_reg,
    type,
    driver: row.driver_name ?? "—",
    status: mapVehicleStatus(row.driver_status),
  };
}

export function mapPromotionRow(row: AdminPromotionRow): AdminPromotionListItem {
  return {
    id: row.id,
    kind: row.kind,
    name: row.name,
    type: PROMOTION_TYPE_LABELS[row.kind],
    status: row.status,
    audienceType: row.audience_type ?? "all",
    assignmentCount: row.assignment_count ?? 0,
    multiplier: row.value_label,
    ends: formatPromotionEnds(row.ends_at),
    isActive: row.is_active,
    multiplierValue: row.multiplier,
    tripGoal: row.trip_goal,
    bonusKes: row.bonus_kes,
    discountPct: row.discount_pct,
    endsAt: row.ends_at,
  };
}

export { initials };
