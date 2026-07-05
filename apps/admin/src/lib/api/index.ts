import {
  getAdminActivityFeed,
  getAdminChartData,
  getAdminDashboardStats,
  getAdminDriverDetail,
  getAdminDriverEfficiency,
  getAdminCustomerGrowth,
  getAdminDriverRides,
  getAdminLiveTracking,
  getAdminPaymentSummary,
  getAdminRideDetail,
  getAdminRiderDetail,
  getAdminRiderRides,
  getBusyDriverIds,
  getFareConfig,
  listAdminDrivers,
  listAdminNotifications,
  listAdminRiders,
  listAdminRides,
  listAdminTransactions,
  listPendingAdminDrivers,
  listAdminDriverApplications,
  listAdminDispatchQueue,
  listAdminComplianceExpiring,
  listAdminSafetyIncidents,
  listAdminAuditLog,
  listAdminPromotions,
  listAdminSupportTickets,
  listAdminVehicles,
  updateFareConfig,
  type RideStatus,
} from "@ride-hailing/core";
import {
  mapActivityFeed,
  mapChartData,
  mapDashboardStats,
  mapDriverDetail,
  mapDriverRow,
  mapFareConfig,
  mapLiveTracking,
  mapNotificationRow,
  mapPaymentSummary,
  mapPendingDriver,
  mapPromotionRow,
  mapRideDetail,
  mapRiderDetail,
  mapRiderRow,
  mapRideRow,
  mapSupportTicket,
  mapTransactionRow,
  mapVehicleRow,
  toFareConfigInput,
  type AdminDriverDetail,
  type AdminPendingDriver,
  type AdminRiderDetail,
  type AdminRideDetail,
  type AdminDriverListItem,
  type AdminRiderListItem,
  type AdminRideListItem,
  type AdminFareConfigView,
  type AdminPromotionListItem,
  type AdminSupportTicket,
  type AdminVehicleListItem,
} from "./mappers";

export async function fetchDashboardStats() {
  const stats = await getAdminDashboardStats();
  return mapDashboardStats(stats);
}

export async function fetchDrivers(): Promise<AdminDriverListItem[]> {
  const [rows, busyIds] = await Promise.all([
    listAdminDrivers(),
    getBusyDriverIds(),
  ]);
  return rows.map((row) => mapDriverRow(row, busyIds));
}

export async function fetchRiders(): Promise<AdminRiderListItem[]> {
  const rows = await listAdminRiders();
  return rows.map((row) => mapRiderRow(row));
}

export async function fetchRides(options?: {
  status?: RideStatus;
}): Promise<AdminRideListItem[]> {
  const rows = await listAdminRides({ limit: 200, status: options?.status });
  return rows.map(mapRideRow);
}

export async function fetchDriverDetail(
  driverId: string
): Promise<AdminDriverDetail | null> {
  const [row, busyIds] = await Promise.all([
    getAdminDriverDetail(driverId),
    getBusyDriverIds(),
  ]);
  if (!row) return null;
  return mapDriverDetail(row, busyIds);
}

export async function fetchDriverRides(driverId: string) {
  const rows = await getAdminDriverRides(driverId);
  return rows.map(mapRideRow);
}

export async function fetchPendingDrivers(): Promise<AdminPendingDriver[]> {
  const rows = await listPendingAdminDrivers();
  return rows.map(mapPendingDriver);
}

export async function fetchRiderDetail(
  riderId: string
): Promise<AdminRiderDetail | null> {
  const row = await getAdminRiderDetail(riderId);
  if (!row) return null;
  return mapRiderDetail(row);
}

export async function fetchRiderRides(riderId: string) {
  const rows = await getAdminRiderRides(riderId);
  return rows.map(mapRideRow);
}

export async function fetchRideDetail(
  rideId: string
): Promise<AdminRideDetail | null> {
  const row = await getAdminRideDetail(rideId);
  if (!row) return null;
  return mapRideDetail(row);
}

export async function fetchPaymentSummary() {
  const summary = await getAdminPaymentSummary();
  return mapPaymentSummary(summary);
}

export async function fetchTransactions() {
  const rows = await listAdminTransactions();
  return rows.map(mapTransactionRow);
}

export async function fetchDashboardCharts(days = 7) {
  const rows = await getAdminChartData(days);
  return mapChartData(rows);
}

export async function fetchDriverEfficiency() {
  return getAdminDriverEfficiency();
}

export async function fetchCustomerGrowth() {
  return getAdminCustomerGrowth();
}

export async function fetchActivityFeed() {
  const rows = await getAdminActivityFeed();
  return mapActivityFeed(rows);
}

export async function fetchNotifications() {
  const rows = await listAdminNotifications();
  return rows.map(mapNotificationRow);
}

export async function fetchFareConfig() {
  const row = await getFareConfig();
  return mapFareConfig(row);
}

export async function saveFareConfig(input: AdminFareConfigView) {
  const row = await updateFareConfig(toFareConfigInput(input));
  return mapFareConfig(row);
}

export async function fetchLiveTracking() {
  const data = await getAdminLiveTracking();
  return mapLiveTracking(data);
}

export async function fetchDispatchQueue() {
  const rows = await listAdminDispatchQueue(3);
  return rows.map(mapRideRow);
}

export async function fetchDriverApplications() {
  const rows = await listAdminDriverApplications();
  return rows.map(mapPendingDriver);
}

export async function fetchComplianceExpiring() {
  const rows = await listAdminComplianceExpiring(30);
  return rows.map((row) => mapPendingDriver(row));
}

export async function fetchSafetyIncidents() {
  return listAdminSafetyIncidents(50);
}

export async function fetchAuditLog(limit = 100, offset = 0) {
  return listAdminAuditLog(limit, offset);
}

export async function fetchSupportTickets(): Promise<AdminSupportTicket[]> {
  const rows = await listAdminSupportTickets();
  return rows.map(mapSupportTicket);
}

export async function fetchVehicles(): Promise<AdminVehicleListItem[]> {
  const rows = await listAdminVehicles();
  return rows.map(mapVehicleRow);
}

export async function fetchPromotions(): Promise<AdminPromotionListItem[]> {
  const rows = await listAdminPromotions();
  return rows.map(mapPromotionRow);
}

export * from "./auth";
export * from "./config";
export * from "./mappers";
export * from "./mutations";
