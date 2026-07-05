import { getSupabaseClient } from "../supabase/client";
import { RIDE_LIST_SELECT, getActiveRides } from "./rides";
import { listDriverProfiles, type DriverProfileRow } from "./drivers";
import type { KES, Ride, RideStatus, RiderAccount, User } from "../types";

export interface AdminDashboardStats {
  totalDrivers: number;
  onlineDrivers: number;
  activeRides: number;
  completedToday: number;
  totalRiders: number;
  revenueTodayKes: KES;
  cancellationRatePct: number;
  openSupportTickets: number;
  highPrioritySupportTickets: number;
}

export interface AdminRideRow extends Ride {
  rider_name: string | null;
  driver_name: string | null;
  driver_lat?: number | null;
  driver_lng?: number | null;
}

const ACTIVE_BUSY_STATUSES = new Set<RideStatus>([
  "accepted",
  "arriving",
  "in_progress",
]);

export async function getBusyDriverIds(): Promise<Set<string>> {
  const rides = await getActiveRides();
  const ids = new Set<string>();
  for (const ride of rides) {
    if (ride.driver_id && ACTIVE_BUSY_STATUSES.has(ride.status)) {
      ids.add(ride.driver_id);
    }
  }
  return ids;
}

export async function listAdminDrivers(): Promise<DriverProfileRow[]> {
  return listDriverProfiles();
}

export async function listAdminRiders(): Promise<
  Array<
    User & {
      rider_profile: RiderAccount["rider_profile"];
      wallet_balance_kes: KES;
    }
  >
> {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select("*, rider_profiles(*), wallets(balance_kes)")
    .eq("role", "rider")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => {
    const riderProfiles = row.rider_profiles as
      | RiderAccount["rider_profile"]
      | RiderAccount["rider_profile"][]
      | null;
    const wallets = row.wallets as { balance_kes: KES } | { balance_kes: KES }[] | null;
    const rider_profile = Array.isArray(riderProfiles)
      ? riderProfiles[0] ?? null
      : riderProfiles ?? null;
    const wallet = Array.isArray(wallets) ? wallets[0] : wallets;

    const { rider_profiles: _rp, wallets: _w, ...user } = row;
    return {
      ...(user as User),
      rider_profile,
      wallet_balance_kes: (wallet?.balance_kes ?? 0) as KES,
    };
  });
}

export async function listAdminRides(options?: {
  limit?: number;
  status?: RideStatus;
}): Promise<AdminRideRow[]> {
  const limit = options?.limit ?? 100;
  let query = getSupabaseClient()
    .from("rides")
    .select(RIDE_LIST_SELECT)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (options?.status) {
    query = query.eq("status", options.status);
  }

  const { data, error } = await query;
  if (error) throw error;

  const rides = (data ?? []) as Ride[];
  const userIds = new Set<string>();
  for (const ride of rides) {
    userIds.add(ride.rider_id);
    if (ride.driver_id) userIds.add(ride.driver_id);
  }

  const names = new Map<string, string>();
  if (userIds.size > 0) {
    const { data: users, error: usersError } = await getSupabaseClient()
      .from("users")
      .select("id, name")
      .in("id", [...userIds]);

    if (usersError) throw usersError;
    for (const user of users ?? []) {
      names.set(user.id, user.name ?? "Unknown");
    }
  }

  return rides.map((ride) => ({
    ...ride,
    rider_name: names.get(ride.rider_id) ?? null,
    driver_name: ride.driver_id ? names.get(ride.driver_id) ?? null : null,
  }));
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const client = getSupabaseClient();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startIso = startOfDay.toISOString();

  const [
    driversResult,
    onlineResult,
    ridersResult,
    activeRides,
    completedTodayResult,
    revenueResult,
    cancelledResult,
    totalRidesResult,
    openTicketsResult,
    highPriorityTicketsResult,
  ] = await Promise.all([
    client.from("driver_profiles").select("user_id", { count: "exact", head: true }),
    client
      .from("driver_profiles")
      .select("user_id", { count: "exact", head: true })
      .eq("status", "approved")
      .eq("is_online", true),
    client.from("users").select("id", { count: "exact", head: true }).eq("role", "rider"),
    getActiveRides(),
    client
      .from("rides")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed")
      .gte("completed_at", startIso),
    client
      .from("rides")
      .select("fare_kes")
      .eq("status", "completed")
      .gte("completed_at", startIso),
    client
      .from("rides")
      .select("id", { count: "exact", head: true })
      .eq("status", "cancelled")
      .gte("created_at", startIso),
    client
      .from("rides")
      .select("id", { count: "exact", head: true })
      .gte("created_at", startIso),
    client
      .from("support_tickets")
      .select("id", { count: "exact", head: true })
      .in("status", ["open", "in_progress"]),
    client
      .from("support_tickets")
      .select("id", { count: "exact", head: true })
      .in("status", ["open", "in_progress"])
      .in("priority", ["high", "urgent"]),
  ]);

  if (driversResult.error) throw driversResult.error;
  if (onlineResult.error) throw onlineResult.error;
  if (ridersResult.error) throw ridersResult.error;
  if (completedTodayResult.error) throw completedTodayResult.error;
  if (revenueResult.error) throw revenueResult.error;
  if (cancelledResult.error) throw cancelledResult.error;
  if (totalRidesResult.error) throw totalRidesResult.error;
  if (openTicketsResult.error) throw openTicketsResult.error;
  if (highPriorityTicketsResult.error) throw highPriorityTicketsResult.error;

  const revenueTodayKes = (revenueResult.data ?? []).reduce(
    (sum, row) => sum + (row.fare_kes ?? 0),
    0
  ) as KES;

  const totalToday = totalRidesResult.count ?? 0;
  const cancelledToday = cancelledResult.count ?? 0;
  const cancellationRatePct =
    totalToday > 0 ? Math.round((cancelledToday / totalToday) * 1000) / 10 : 0;

  return {
    totalDrivers: driversResult.count ?? 0,
    onlineDrivers: onlineResult.count ?? 0,
    activeRides: activeRides.length,
    completedToday: completedTodayResult.count ?? 0,
    totalRiders: ridersResult.count ?? 0,
    revenueTodayKes,
    cancellationRatePct,
    openSupportTickets: openTicketsResult.count ?? 0,
    highPrioritySupportTickets: highPriorityTicketsResult.count ?? 0,
  };
}

export interface AdminRideEventRow {
  status: string;
  at: string;
  actor: string;
}

export interface AdminDriverDetailRow extends DriverProfileRow {
  total_trips: number;
  earnings_kes: number;
}

export async function getAdminDriverDetail(
  driverId: string
): Promise<AdminDriverDetailRow | null> {
  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .select("*, users!inner(id, name, email, phone, created_at)")
    .eq("user_id", driverId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const { count: totalTrips } = await getSupabaseClient()
    .from("rides")
    .select("id", { count: "exact", head: true })
    .eq("driver_id", driverId)
    .eq("status", "completed");

  const { data: earningsRows, error: earningsError } = await getSupabaseClient()
    .from("rides")
    .select("driver_share_kes, fare_kes")
    .eq("driver_id", driverId)
    .eq("status", "completed");

  if (earningsError) throw earningsError;

  const earnings_kes = (earningsRows ?? []).reduce(
    (sum, row) => sum + (row.driver_share_kes ?? row.fare_kes ?? 0),
    0
  );

  return {
    ...(data as DriverProfileRow),
    total_trips: totalTrips ?? 0,
    earnings_kes,
  };
}

export async function listPendingAdminDrivers(): Promise<DriverProfileRow[]> {
  return listDriverProfiles("pending");
}

/** Driver applications awaiting review (pending + needs_info). */
export async function listAdminDriverApplications(): Promise<DriverProfileRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .select("*, users!inner(id, name, phone, email, created_at)")
    .in("status", ["pending", "needs_info"])
    .order("user_id", { ascending: false });

  if (error) throw error;
  return (data ?? []) as DriverProfileRow[];
}

export async function listAdminComplianceExpiring(withinDays = 30): Promise<DriverProfileRow[]> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() + withinDays);
  const cutoffIso = cutoff.toISOString().slice(0, 10);

  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .select("*, users!inner(id, name, phone, email)")
    .eq("status", "approved")
    .or(`license_expires_at.lte.${cutoffIso},insurance_expires_at.lte.${cutoffIso}`)
    .order("license_expires_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as DriverProfileRow[];
}

export interface AdminSafetyIncidentRow {
  id: string;
  ride_id: string;
  user_id: string;
  incident_type: string;
  lat: number | null;
  lng: number | null;
  metadata: Record<string, unknown>;
  created_at: string;
  rider_name: string | null;
  driver_name: string | null;
}

export async function listAdminSafetyIncidents(limit = 50): Promise<AdminSafetyIncidentRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("safety_incidents")
    .select("id, ride_id, user_id, incident_type, lat, lng, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;

  const rideIds = [...new Set((data ?? []).map((r) => r.ride_id))];
  let rideNames = new Map<string, { rider_name: string | null; driver_name: string | null }>();
  if (rideIds.length > 0) {
    const { data: rides } = await getSupabaseClient()
      .from("rides")
      .select("id, rider:users!rides_rider_id_fkey(name), driver:users!rides_driver_id_fkey(name)")
      .in("id", rideIds);
    for (const ride of rides ?? []) {
      const rider = ride.rider as { name: string | null } | { name: string | null }[] | null;
      const driver = ride.driver as { name: string | null } | { name: string | null }[] | null;
      rideNames.set(ride.id, {
        rider_name: Array.isArray(rider) ? rider[0]?.name ?? null : rider?.name ?? null,
        driver_name: Array.isArray(driver) ? driver[0]?.name ?? null : driver?.name ?? null,
      });
    }
  }

  return (data ?? []).map((row) => {
    const names = rideNames.get(row.ride_id);
    return {
      id: row.id,
      ride_id: row.ride_id,
      user_id: row.user_id,
      incident_type: row.incident_type,
      lat: row.lat,
      lng: row.lng,
      metadata: (row.metadata as Record<string, unknown>) ?? {},
      created_at: row.created_at,
      rider_name: names?.rider_name ?? null,
      driver_name: names?.driver_name ?? null,
    };
  });
}

export async function listAdminAuditLog(limit = 100, offset = 0) {
  const { data, error } = await getSupabaseClient()
    .from("admin_audit_log")
    .select("*, admin:users!admin_audit_log_admin_id_fkey(name, email)")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;
  return data ?? [];
}

/** Rides waiting for match beyond threshold (dispatch queue). */
export async function listAdminDispatchQueue(staleMinutes = 3): Promise<AdminLiveRideRow[]> {
  const rides = await listAdminRides({ limit: 100 });
  const cutoff = Date.now() - staleMinutes * 60_000;
  return rides.filter((r) => {
    if (r.status !== "requested" && r.status !== "matched") return false;
    const created = new Date(r.created_at).getTime();
    return created <= cutoff;
  });
}

export async function getAdminRiderDetail(riderId: string) {
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select("*, rider_profiles(*), wallets(balance_kes)")
    .eq("id", riderId)
    .eq("role", "rider")
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const riderProfiles = data.rider_profiles as
    | RiderAccount["rider_profile"]
    | RiderAccount["rider_profile"][]
    | null;
  const wallets = data.wallets as { balance_kes: KES } | { balance_kes: KES }[] | null;
  const rider_profile = Array.isArray(riderProfiles)
    ? riderProfiles[0] ?? null
    : riderProfiles ?? null;
  const wallet = Array.isArray(wallets) ? wallets[0] : wallets;

  const { data: places, error: placesError } = await getSupabaseClient()
    .from("saved_places")
    .select("*")
    .eq("user_id", riderId)
    .order("place_type");

  if (placesError) throw placesError;

  const { rider_profiles: _rp, wallets: _w, ...user } = data;

  return {
    ...(user as User),
    rider_profile,
    wallet_balance_kes: (wallet?.balance_kes ?? 0) as KES,
    saved_places: (places ?? []).map((p) => ({
      ...p,
      lat: Number(p.lat),
      lng: Number(p.lng),
    })),
  };
}

export async function getAdminRideDetail(
  rideId: string
): Promise<(AdminRideRow & { events: AdminRideEventRow[] }) | null> {
  const { data: ride, error } = await getSupabaseClient()
    .from("rides")
    .select("*")
    .eq("id", rideId)
    .maybeSingle();

  if (error) throw error;
  if (!ride) return null;

  const userIds = new Set<string>([ride.rider_id]);
  if (ride.driver_id) userIds.add(ride.driver_id);

  let driver_lat: number | null = null;
  let driver_lng: number | null = null;
  if (ride.driver_id) {
    const { data: driverLoc, error: driverLocError } = await getSupabaseClient()
      .from("driver_locations")
      .select("lat, lng")
      .eq("driver_id", ride.driver_id)
      .maybeSingle();

    if (driverLocError) throw driverLocError;
    if (driverLoc) {
      driver_lat = Number(driverLoc.lat);
      driver_lng = Number(driverLoc.lng);
    }
  }

  const names = new Map<string, string>();
  const { data: users, error: usersError } = await getSupabaseClient()
    .from("users")
    .select("id, name")
    .in("id", [...userIds]);

  if (usersError) throw usersError;
  for (const user of users ?? []) {
    names.set(user.id, user.name ?? "Unknown");
  }

  const { data: eventRows, error: eventsError } = await getSupabaseClient()
    .from("ride_events")
    .select("to_status, created_at, actor_id")
    .eq("ride_id", rideId)
    .order("created_at", { ascending: true });

  if (eventsError) throw eventsError;

  const actorIds = new Set<string>();
  for (const row of eventRows ?? []) {
    if (row.actor_id) actorIds.add(row.actor_id);
  }

  const actorNames = new Map<string, string>();
  if (actorIds.size > 0) {
    const { data: actors, error: actorsError } = await getSupabaseClient()
      .from("users")
      .select("id, name")
      .in("id", [...actorIds]);

    if (actorsError) throw actorsError;
    for (const actor of actors ?? []) {
      actorNames.set(actor.id, actor.name ?? "User");
    }
  }

  let events: AdminRideEventRow[] = (eventRows ?? []).map((row) => ({
    status: row.to_status,
    at: row.created_at,
    actor: row.actor_id
      ? actorNames.get(row.actor_id) ?? "User"
      : "System",
  }));

  if (events.length === 0) {
    events = buildRideTimelineFromRide(ride as Ride, names);
  }

  return {
    ...(ride as Ride),
    rider_name: names.get(ride.rider_id) ?? null,
    driver_name: ride.driver_id ? names.get(ride.driver_id) ?? null : null,
    driver_lat,
    driver_lng,
    events,
  };
}

function buildRideTimelineFromRide(
  ride: Ride,
  names: Map<string, string>
): AdminRideEventRow[] {
  const items: AdminRideEventRow[] = [
    {
      status: "requested",
      at: ride.created_at,
      actor: names.get(ride.rider_id) ?? "Rider",
    },
  ];

  if (ride.matched_at) {
    items.push({ status: "matched", at: ride.matched_at, actor: "System" });
  }
  if (ride.accepted_at) {
    items.push({
      status: "accepted",
      at: ride.accepted_at,
      actor: ride.driver_id
        ? names.get(ride.driver_id) ?? "Driver"
        : "Driver",
    });
  }
  if (ride.status === "in_progress" || ride.status === "completed") {
    items.push({
      status: "in_progress",
      at: ride.accepted_at ?? ride.created_at,
      actor: ride.driver_id
        ? names.get(ride.driver_id) ?? "Driver"
        : "Driver",
    });
  }
  if (ride.completed_at) {
    items.push({
      status: "completed",
      at: ride.completed_at,
      actor: ride.driver_id
        ? names.get(ride.driver_id) ?? "Driver"
        : "System",
    });
  }
  if (ride.status === "cancelled") {
    items.push({
      status: "cancelled",
      at: ride.completed_at ?? ride.created_at,
      actor: "System",
    });
  }

  return items;
}

export async function getAdminDriverRides(driverId: string): Promise<AdminRideRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("rides")
    .select(RIDE_LIST_SELECT)
    .eq("driver_id", driverId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) throw error;

  const rides = (data ?? []) as Ride[];
  const riderIds = [...new Set(rides.map((r) => r.rider_id))];
  const names = new Map<string, string>();

  if (riderIds.length > 0) {
    const { data: riders, error: ridersError } = await getSupabaseClient()
      .from("users")
      .select("id, name")
      .in("id", riderIds);

    if (ridersError) throw ridersError;
    for (const rider of riders ?? []) {
      names.set(rider.id, rider.name ?? "Unknown");
    }
  }

  return rides.map((ride) => ({
    ...ride,
    rider_name: names.get(ride.rider_id) ?? null,
    driver_name: null,
  }));
}

export async function getAdminRiderRides(riderId: string): Promise<AdminRideRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("rides")
    .select(RIDE_LIST_SELECT)
    .eq("rider_id", riderId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;

  const rides = (data ?? []) as Ride[];
  const driverIds = [
    ...new Set(rides.map((r) => r.driver_id).filter(Boolean) as string[]),
  ];
  const names = new Map<string, string>();

  if (driverIds.length > 0) {
    const { data: drivers, error: driversError } = await getSupabaseClient()
      .from("users")
      .select("id, name")
      .in("id", driverIds);

    if (driversError) throw driversError;
    for (const driver of drivers ?? []) {
      names.set(driver.id, driver.name ?? "Unknown");
    }
  }

  return rides.map((ride) => ({
    ...ride,
    rider_name: null,
    driver_name: ride.driver_id ? names.get(ride.driver_id) ?? null : null,
  }));
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export interface AdminPaymentSummary {
  revenue7dKes: KES;
  pendingPayouts: number;
  successRatePct: number;
  driverSharePct: number;
  platformSharePct: number;
}

export interface AdminTransactionRow {
  id: string;
  user_id: string;
  user_name: string | null;
  ride_id: string | null;
  type: string;
  amount_kes: KES;
  mpesa_ref: string | null;
  status: string;
  created_at: string;
  refunded_transaction_id: string | null;
}

export interface AdminChartDay {
  day: string;
  revenue: number;
  trips: number;
}

export interface AdminActivityRow {
  id: string;
  type: "ride" | "driver" | "payment" | "support";
  text: string;
  at: string;
}

export interface AdminLiveDriverRow {
  id: string;
  name: string;
  lat: number;
  lng: number;
  status: "online" | "busy";
}

export interface AdminLiveRideRow extends AdminRideRow {}

export async function getAdminPaymentSummary(): Promise<AdminPaymentSummary> {
  const client = getSupabaseClient();
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sinceIso = sevenDaysAgo.toISOString();

  const [revenueResult, pendingResult, txResult, fareResult] = await Promise.all([
    client
      .from("rides")
      .select("fare_kes")
      .eq("status", "completed")
      .gte("completed_at", sinceIso),
    client
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("type", "payout")
      .eq("status", "pending"),
    client
      .from("transactions")
      .select("status")
      .gte("created_at", sinceIso),
    client.from("fare_config").select("driver_share_pct").eq("id", 1).single(),
  ]);

  if (revenueResult.error) throw revenueResult.error;
  if (pendingResult.error) throw pendingResult.error;
  if (txResult.error) throw txResult.error;
  if (fareResult.error) throw fareResult.error;

  const revenue7dKes = (revenueResult.data ?? []).reduce(
    (sum, row) => sum + (row.fare_kes ?? 0),
    0
  ) as KES;

  const txs = txResult.data ?? [];
  const successCount = txs.filter((t) => t.status === "success").length;
  const successRatePct =
    txs.length > 0 ? Math.round((successCount / txs.length) * 1000) / 10 : 100;

  const driverShareDecimal = Number(fareResult.data?.driver_share_pct ?? 0.8);
  const driverSharePct = Math.round(driverShareDecimal * 100);

  return {
    revenue7dKes,
    pendingPayouts: pendingResult.count ?? 0,
    successRatePct,
    driverSharePct,
    platformSharePct: 100 - driverSharePct,
  };
}

export async function listAdminTransactions(
  limit = 50
): Promise<AdminTransactionRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("transactions")
    .select("*, users(name)")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;

  return (data ?? []).map((row) => {
    const users = row.users as { name: string | null } | { name: string | null }[] | null;
    const user = Array.isArray(users) ? users[0] : users;
    const { users: _u, ...txn } = row;
    return {
      ...(txn as Omit<AdminTransactionRow, "user_name">),
      user_name: user?.name ?? null,
    };
  });
}

export async function getAdminChartData(days = 7): Promise<AdminChartDay[]> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));

  const { data, error } = await getSupabaseClient()
    .from("rides")
    .select("fare_kes, completed_at")
    .eq("status", "completed")
    .gte("completed_at", start.toISOString());

  if (error) throw error;

  const buckets = new Map<string, { revenue: number; trips: number }>();
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, { revenue: 0, trips: 0 });
  }

  for (const row of data ?? []) {
    if (!row.completed_at) continue;
    const key = row.completed_at.slice(0, 10);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.revenue += row.fare_kes ?? 0;
    bucket.trips += 1;
  }

  return [...buckets.entries()].map(([key, value]) => {
    const date = new Date(`${key}T12:00:00`);
    return {
      day: DAY_LABELS[date.getDay()],
      revenue: value.revenue,
      trips: value.trips,
    };
  });
}

export async function getAdminActivityFeed(
  limit = 20
): Promise<AdminActivityRow[]> {
  const client = getSupabaseClient();

  const [eventsResult, txResult] = await Promise.all([
    client
      .from("ride_events")
      .select("id, to_status, created_at, ride_id, rides(pickup_address, dropoff_address)")
      .order("created_at", { ascending: false })
      .limit(limit),
    client
      .from("transactions")
      .select("id, type, amount_kes, status, created_at, users(name)")
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);

  if (eventsResult.error) throw eventsResult.error;
  if (txResult.error) throw txResult.error;

  const items: AdminActivityRow[] = [];

  for (const row of eventsResult.data ?? []) {
    const rides = row.rides as
      | { pickup_address: string | null; dropoff_address: string | null }
      | { pickup_address: string | null; dropoff_address: string | null }[]
      | null;
    const ride = Array.isArray(rides) ? rides[0] : rides;
    const route =
      ride?.pickup_address && ride?.dropoff_address
        ? `${ride.pickup_address} → ${ride.dropoff_address}`
        : "network";
    items.push({
      id: `event-${row.id}`,
      type: "ride",
      text: `Ride ${String(row.to_status).replace("_", " ")} — ${route}`,
      at: row.created_at,
    });
  }

  for (const row of txResult.data ?? []) {
    const users = row.users as { name: string | null } | { name: string | null }[] | null;
    const user = Array.isArray(users) ? users[0] : users;
    const name = user?.name ?? "User";
    items.push({
      id: `txn-${row.id}`,
      type: "payment",
      text: `${String(row.type).replace("_", " ")} ${row.status} — ${name}`,
      at: row.created_at,
    });
  }

  return items
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, limit);
}

export async function listAdminNotifications(limit = 50) {
  const { data, error } = await getSupabaseClient()
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data ?? [];
}

export async function getAdminLiveTracking(): Promise<{
  drivers: AdminLiveDriverRow[];
  rides: AdminLiveRideRow[];
  alerts: string[];
  onlineDriverCount: number;
  onlineWithoutLocationCount: number;
  riderLocations: Array<{ ride_id: string; rider_id: string; lat: number; lng: number }>;
}> {
  const client = getSupabaseClient();
  const busyIds = await getBusyDriverIds();

  const [locationsResult, onlineResult, activeRides, pendingPayouts, pendingDrivers, riderLocationsResult] =
    await Promise.all([
      client.rpc("list_admin_online_driver_markers"),
      client
        .from("driver_profiles")
        .select("user_id, is_online, users(name)")
        .eq("status", "approved")
        .eq("is_online", true),
      listAdminRides({ limit: 50 }),
      client
        .from("transactions")
        .select("id", { count: "exact", head: true })
        .eq("type", "payout")
        .eq("status", "pending"),
      client
        .from("driver_profiles")
        .select("user_id", { count: "exact", head: true })
        .eq("status", "pending"),
      client
        .from("ride_locations")
        .select("ride_id, rider_id, lat, lng, updated_at")
        .gte("updated_at", new Date(Date.now() - 2 * 60 * 1000).toISOString()),
    ]);

  if (locationsResult.error) throw locationsResult.error;
  if (onlineResult.error) throw onlineResult.error;
  if (pendingPayouts.error) throw pendingPayouts.error;
  if (pendingDrivers.error) throw pendingDrivers.error;
  if (riderLocationsResult.error) throw riderLocationsResult.error;

  const locationByDriver = new Map<string, { lat: number; lng: number; name?: string }>();
  for (const loc of locationsResult.data ?? []) {
    const row = loc as {
      driver_id: string;
      lat: number | null;
      lng: number | null;
      name?: string | null;
    };
    if (row.lat == null || row.lng == null) continue;
    locationByDriver.set(row.driver_id, {
      lat: Number(row.lat),
      lng: Number(row.lng),
      name: row.name ?? undefined,
    });
  }

  const onlineRows = onlineResult.data ?? [];
  const onlineDriverCount = onlineRows.length;
  let onlineWithoutLocationCount = 0;

  const drivers: AdminLiveDriverRow[] = onlineRows
    .map((row) => {
      const users = row.users as { name: string | null } | { name: string | null }[];
      const user = Array.isArray(users) ? users[0] : users;
      const coords = locationByDriver.get(row.user_id);
      if (!coords) {
        onlineWithoutLocationCount += 1;
        return null;
      }
      return {
        id: row.user_id,
        name: coords.name ?? user?.name ?? "Driver",
        lat: coords.lat,
        lng: coords.lng,
        status: busyIds.has(row.user_id) ? ("busy" as const) : ("online" as const),
      };
    })
    .filter((d): d is AdminLiveDriverRow => d !== null);

  const ACTIVE = new Set<RideStatus>([
    "requested",
    "matched",
    "accepted",
    "arriving",
    "in_progress",
  ]);
  const rides = activeRides.filter((r) => ACTIVE.has(r.status));

  const alerts: string[] = [];
  const pendingDriverCount = pendingDrivers.count ?? 0;
  const pendingPayoutCount = pendingPayouts.count ?? 0;
  if (pendingDriverCount > 0) {
    alerts.push(`${pendingDriverCount} driver${pendingDriverCount === 1 ? "" : "s"} pending approval`);
  }
  if (pendingPayoutCount > 0) {
    alerts.push(`${pendingPayoutCount} payout${pendingPayoutCount === 1 ? "" : "s"} awaiting processing`);
  }
  if (alerts.length === 0) {
    alerts.push("No active alerts");
  }

  return {
    drivers,
    rides,
    alerts,
    onlineDriverCount,
    onlineWithoutLocationCount,
    riderLocations: (riderLocationsResult.data ?? []).map((row) => ({
      ride_id: row.ride_id,
      rider_id: row.rider_id,
      lat: Number(row.lat),
      lng: Number(row.lng),
    })),
  };
}

export interface AdminSupportTicketRow {
  id: string;
  subject: string;
  user_id: string | null;
  reporter_name: string | null;
  priority: "low" | "medium" | "high" | "urgent";
  status: "open" | "in_progress" | "resolved" | "closed";
  assignee_id: string | null;
  body: string | null;
  created_at: string;
  updated_at: string;
  user_name: string | null;
  assignee_name: string | null;
}

export interface AdminVehicleRow {
  driver_id: string;
  vehicle_reg: string;
  vehicle_type: string | null;
  driver_status: "pending" | "approved" | "suspended";
  driver_name: string | null;
}

export interface AdminPromotionRow {
  id: string;
  kind: "surge" | "quest" | "coupon";
  name: string;
  status: "active" | "scheduled" | "ended" | "inactive";
  value_label: string;
  ends_at: string | null;
  is_active: boolean;
  audience_type?: "all" | "rider" | "driver";
  assignment_count?: number;
  multiplier?: number;
  trip_goal?: number;
  bonus_kes?: number;
  discount_pct?: number | null;
}

export async function listAdminSupportTickets(): Promise<AdminSupportTicketRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("support_tickets")
    .select(
      "id, subject, user_id, reporter_name, priority, status, assignee_id, body, created_at, updated_at"
    )
    .order("updated_at", { ascending: false });

  if (error) throw error;

  const userIds = new Set<string>();
  for (const row of data ?? []) {
    if (row.user_id) userIds.add(row.user_id);
    if (row.assignee_id) userIds.add(row.assignee_id);
  }

  const userNames = new Map<string, string>();
  if (userIds.size > 0) {
    const { data: users, error: usersError } = await getSupabaseClient()
      .from("users")
      .select("id, name")
      .in("id", [...userIds]);
    if (usersError) throw usersError;
    for (const user of users ?? []) {
      userNames.set(user.id, user.name ?? "User");
    }
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    subject: row.subject,
    user_id: row.user_id,
    reporter_name: row.reporter_name,
    priority: row.priority,
    status: row.status,
    assignee_id: row.assignee_id,
    body: row.body,
    created_at: row.created_at,
    updated_at: row.updated_at,
    user_name: row.user_id
      ? userNames.get(row.user_id) ?? row.reporter_name
      : row.reporter_name,
    assignee_name: row.assignee_id
      ? userNames.get(row.assignee_id) ?? "Agent"
      : null,
  }));
}

export async function listAdminVehicles(): Promise<AdminVehicleRow[]> {
  const { data, error } = await getSupabaseClient()
    .from("driver_profiles")
    .select("user_id, vehicle_reg, vehicle_type, status, users(name)")
    .not("vehicle_reg", "is", null)
    .neq("vehicle_reg", "")
    .order("vehicle_reg");

  if (error) throw error;

  return (data ?? []).map((row) => {
    const users = row.users as { name: string | null } | { name: string | null }[] | null;
    const user = Array.isArray(users) ? users[0] : users;
    return {
      driver_id: row.user_id,
      vehicle_reg: row.vehicle_reg as string,
      vehicle_type: row.vehicle_type,
      driver_status: row.status,
      driver_name: user?.name ?? null,
    };
  });
}

function promotionStatus(
  isActive: boolean,
  startsAt: string,
  endsAt: string | null
): AdminPromotionRow["status"] {
  const now = Date.now();
  const start = new Date(startsAt).getTime();
  const end = endsAt ? new Date(endsAt).getTime() : null;
  if (!isActive) return "inactive";
  if (start > now) return "scheduled";
  if (end !== null && end <= now) return "ended";
  return "active";
}

export async function listAdminPromotions(): Promise<AdminPromotionRow[]> {
  const client = getSupabaseClient();
  const [surgeResult, questResult, promoResult] = await Promise.all([
    client.from("surge_zones").select("id, name, multiplier, is_active, active_from, active_until"),
    client.from("driver_quests").select("id, title, bonus_kes, trip_goal, is_active, starts_at, ends_at"),
    client.from("promo_codes").select("id, name, code, discount_pct, discount_kes, is_active, starts_at, ends_at, audience_type"),
  ]);

  if (surgeResult.error) throw surgeResult.error;
  if (questResult.error) throw questResult.error;
  if (promoResult.error) throw promoResult.error;

  const promotions: AdminPromotionRow[] = [];

  for (const zone of surgeResult.data ?? []) {
    promotions.push({
      id: zone.id,
      kind: "surge",
      name: zone.name,
      status: promotionStatus(zone.is_active, zone.active_from, zone.active_until),
      value_label: `${Number(zone.multiplier).toFixed(1)}×`,
      ends_at: zone.active_until,
      is_active: zone.is_active,
      multiplier: Number(zone.multiplier),
    });
  }

  for (const quest of questResult.data ?? []) {
    const bonusKes = quest.bonus_kes ?? 0;
    promotions.push({
      id: quest.id,
      kind: "quest",
      name: quest.title,
      status: promotionStatus(quest.is_active, quest.starts_at, quest.ends_at),
      value_label: `KES ${(bonusKes / 100).toLocaleString()} / ${quest.trip_goal} trips`,
      ends_at: quest.ends_at,
      is_active: quest.is_active,
      trip_goal: quest.trip_goal,
      bonus_kes: bonusKes,
    });
  }

  for (const promo of promoResult.data ?? []) {
    const { count: assignmentCount } = await client
      .from("promo_assignments")
      .select("id", { count: "exact", head: true })
      .eq("promo_id", promo.id)
      .eq("is_active", true);
    const value =
      promo.discount_pct != null
        ? `${Number(promo.discount_pct)}% off`
        : promo.discount_kes != null
          ? `KES ${(promo.discount_kes / 100).toLocaleString()} off`
          : promo.code;
    promotions.push({
      id: promo.id,
      kind: "coupon",
      name: promo.name,
      status: promotionStatus(promo.is_active, promo.starts_at, promo.ends_at),
      value_label: value,
      ends_at: promo.ends_at,
      is_active: promo.is_active,
      audience_type: (promo.audience_type as "all" | "rider" | "driver" | null) ?? "all",
      assignment_count: assignmentCount ?? 0,
      discount_pct: promo.discount_pct != null ? Number(promo.discount_pct) : null,
    });
  }

  return promotions.sort((a, b) => {
    const order = { active: 0, scheduled: 1, inactive: 2, ended: 3 };
    return order[a.status] - order[b.status];
  });
}

/* ---- Analytics queries ---- */

export interface AdminDriverEfficiency {
  totalDrivers: number;
  avgRating: number;
  avgTripsPerDriver: number;
  topDrivers: Array<{
    driverId: string;
    name: string;
    trips: number;
    rating: number;
    acceptanceRate: number;
  }>;
}

export async function getAdminDriverEfficiency(): Promise<AdminDriverEfficiency> {
  const client = getSupabaseClient();

  // Get all drivers who have completed at least one ride
  const { data: completedRides, error: ridesError } = await client
    .from("rides")
    .select("driver_id, driver_rating")
    .eq("status", "completed")
    .not("driver_id", "is", null);

  if (ridesError) throw ridesError;

  const driverTrips = new Map<string, { trips: number; ratings: number[] }>();
  for (const ride of completedRides ?? []) {
    const dId = ride.driver_id as string;
    const entry = driverTrips.get(dId) ?? { trips: 0, ratings: [] };
    entry.trips += 1;
    if (ride.driver_rating != null) {
      entry.ratings.push(ride.driver_rating);
    }
    driverTrips.set(dId, entry);
  }

  // Fetch driver names
  const driverIds = [...driverTrips.keys()];
  const names = new Map<string, string>();
  if (driverIds.length > 0) {
    const { data: users } = await client
      .from("users")
      .select("id, name")
      .in("id", driverIds);
    for (const u of users ?? []) {
      names.set(u.id, u.name ?? "Unknown");
    }
  }

  // Compute acceptance rates from ride_events
  const acceptanceRates = new Map<string, number>();
  if (driverIds.length > 0) {
    for (const dId of driverIds) {
      const { data: events } = await client
        .from("ride_events")
        .select("to_status")
        .eq("actor_id", dId)
        .in("to_status", ["accepted", "no_driver_found"]); // accepted = accepted offer; approximate

      const total = events?.length ?? 0;
      const accepted = (events ?? []).filter((e) => e.to_status === "accepted").length;
      acceptanceRates.set(dId, total > 0 ? accepted / total : 0);
    }
  }

  const totalDrivers = driverTrips.size;
  const allRatings = [...driverTrips.values()].flatMap((e) => e.ratings);
  const avgRating =
    allRatings.length > 0
      ? allRatings.reduce((a, b) => a + b, 0) / allRatings.length
      : 0;
  const avgTripsPerDriver = totalDrivers > 0
    ? [...driverTrips.values()].reduce((a, e) => a + e.trips, 0) / totalDrivers
    : 0;

  const topDrivers = [...driverTrips.entries()]
    .map(([driverId, data]) => ({
      driverId,
      name: names.get(driverId) ?? "Unknown",
      trips: data.trips,
      rating:
        data.ratings.length > 0
          ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length
          : 0,
      acceptanceRate: acceptanceRates.get(driverId) ?? 0,
    }))
    .sort((a, b) => b.trips - a.trips)
    .slice(0, 10);

  return {
    totalDrivers,
    avgRating: Math.round(avgRating * 100) / 100,
    avgTripsPerDriver: Math.round(avgTripsPerDriver * 10) / 10,
    topDrivers,
  };
}

export interface AdminCustomerGrowth {
  daily: Array<{ date: string; count: number }>;
  weekly: Array<{ week: string; count: number }>;
  total: number;
}

export async function getAdminCustomerGrowth(): Promise<AdminCustomerGrowth> {
  const client = getSupabaseClient();

  const { data: riders, error } = await client
    .from("users")
    .select("created_at")
    .eq("role", "rider")
    .order("created_at", { ascending: true });

  if (error) throw error;

  const total = riders?.length ?? 0;

  // Daily buckets for last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const dailyMap = new Map<string, number>();
  const weeklyMap = new Map<string, number>();

  for (const rider of riders ?? []) {
    const created = new Date(rider.created_at);

    // Daily
    const dayKey = created.toISOString().slice(0, 10); // YYYY-MM-DD
    if (created >= thirtyDaysAgo) {
      dailyMap.set(dayKey, (dailyMap.get(dayKey) ?? 0) + 1);
    }

    // Weekly
    const weekStart = new Date(created);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekKey = weekStart.toISOString().slice(0, 10);
    weeklyMap.set(weekKey, (weeklyMap.get(weekKey) ?? 0) + 1);
  }

  const daily = [...dailyMap.entries()]
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const weekly = [...weeklyMap.entries()]
    .map(([week, count]) => ({ week, count }))
    .sort((a, b) => a.week.localeCompare(b.week))
    .slice(-12); // last 12 weeks

  return { daily, weekly, total };
}

/* ---- Admin RBAC ---- */

export type AdminRole = "super_admin" | "admin" | "support" | "analyst";

export async function getAdminRole(
  userId: string
): Promise<AdminRole | null> {
  const {
    data: { user },
  } = await getSupabaseClient().auth.getUser();

  if (user?.id === userId) {
    const { data: rpcRole, error: rpcError } = await getSupabaseClient().rpc(
      "get_my_admin_role"
    );
    if (!rpcError && rpcRole) {
      return rpcRole as AdminRole;
    }
  }

  const { data, error } = await getSupabaseClient()
    .from("admin_permissions")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return data.role as AdminRole;
}

export async function getMyAdminRole(): Promise<AdminRole | null> {
  const { data, error } = await getSupabaseClient().rpc("get_my_admin_role");
  if (error || !data) return null;
  return data as AdminRole;
}

export async function listAdminRoles(): Promise<
  Array<{ user_id: string; role: AdminRole; name: string | null; email: string | null }>
> {
  const { data, error } = await getSupabaseClient()
    .from("admin_permissions")
    .select("user_id, role, users(name, email)")
    .order("created_at", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => {
    const usersRaw = row.users as
      | { name: string | null; email: string | null }
      | { name: string | null; email: string | null }[]
      | null;
    const users = Array.isArray(usersRaw) ? usersRaw[0] : usersRaw;
    return {
      user_id: row.user_id as string,
      role: row.role as AdminRole,
      name: users?.name ?? null,
      email: users?.email ?? null,
    };
  });
}

export async function setAdminRole(
  userId: string,
  role: AdminRole
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("admin_permissions")
    .upsert({ user_id: userId, role }, { onConflict: "user_id" });

  if (error) throw error;
}

/** Parse comma/newline-separated emails from admin form text. */
export function parseEmailList(raw: string): string[] {
  return [
    ...new Set(
      raw
        .split(/[\s,]+/)
        .map((value) => value.trim().toLowerCase())
        .filter((value) => value.length > 0 && value.includes("@"))
    ),
  ];
}

export async function getUserByEmail(
  email: string
): Promise<{ id: string; name: string | null; email: string | null; role: string } | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;

  const { data, error } = await getSupabaseClient()
    .from("users")
    .select("id, name, email, role")
    .ilike("email", normalized)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id as string,
    name: data.name as string | null,
    email: data.email as string | null,
    role: data.role as string,
  };
}

export async function resolveUserIdsFromEmails(
  emails: string[],
  options?: { requiredRole?: "rider" | "driver" | "admin" }
): Promise<{ userIds: string[]; notFound: string[] }> {
  const unique = [
    ...new Set(emails.map((email) => email.trim().toLowerCase()).filter(Boolean)),
  ];
  if (unique.length === 0) {
    return { userIds: [], notFound: [] };
  }

  const orFilter = unique.map((email) => `email.ilike.${email}`).join(",");
  const { data, error } = await getSupabaseClient()
    .from("users")
    .select("id, email, role")
    .or(orFilter);

  if (error) throw error;

  const byEmail = new Map<string, { id: string; role: string }>();
  for (const row of data ?? []) {
    if (row.email) {
      byEmail.set(String(row.email).toLowerCase(), {
        id: row.id as string,
        role: row.role as string,
      });
    }
  }

  const userIds: string[] = [];
  const notFound: string[] = [];

  for (const email of unique) {
    const match = byEmail.get(email);
    if (!match) {
      notFound.push(email);
      continue;
    }
    if (options?.requiredRole && match.role !== options.requiredRole) {
      throw new Error(`${email} is not a ${options.requiredRole} account.`);
    }
    userIds.push(match.id);
  }

  return { userIds, notFound };
}

export async function setAdminRoleByEmail(
  email: string,
  role: AdminRole
): Promise<void> {
  const user = await getUserByEmail(email);
  if (!user) {
    throw new Error(
      "No account found for that email. Use Invite staff to add new team members."
    );
  }
  if (user.role !== "admin") {
    throw new Error(
      "That email is not an admin account yet. Use Invite staff to send an invite."
    );
  }
  await setAdminRole(user.id, role);
}

export async function deleteAdminRoleByEmail(email: string): Promise<void> {
  const user = await getUserByEmail(email);
  if (!user) {
    throw new Error("No account found for that email.");
  }
  await deleteAdminRole(user.id);
}

export async function deleteAdminRole(userId: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("admin_permissions")
    .delete()
    .eq("user_id", userId);

  if (error) throw error;
}

