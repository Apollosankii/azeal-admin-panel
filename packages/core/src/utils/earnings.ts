import type { Ride, Transaction } from "../types";

export type EarningsPeriod = "today" | "week" | "month";

export interface EarningsDailyPoint {
  day: string;
  totalKes: number;
  fareKes: number;
  tipKes: number;
  bonusKes: number;
  tripCount: number;
}

export interface EarningsSummary {
  totalKes: number;
  ridesCount: number;
  transactions: Transaction[];
  fareKes?: number;
  tipKes?: number;
  bonusKes?: number;
  daily?: EarningsDailyPoint[];
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getPeriodStart(period: EarningsPeriod): Date {
  if (period === "today") {
    return startOfToday();
  }

  const d = startOfToday();

  if (period === "week") {
    const day = d.getDay();
    const diff = day === 0 ? 6 : day - 1;
    d.setDate(d.getDate() - diff);
    return d;
  }

  d.setDate(1);
  return d;
}

export function filterRidesByPeriod(rides: Ride[], period: EarningsPeriod): Ride[] {
  const start = getPeriodStart(period);
  return rides.filter((ride) => {
    if (ride.status !== "completed") return false;
    const at = ride.completed_at ?? ride.created_at;
    return new Date(at) >= start;
  });
}

export function summarizeDriverEarnings(
  transactions: Transaction[],
  rides: Ride[],
  period: EarningsPeriod
): EarningsSummary {
  const start = getPeriodStart(period);

  const earningTransactions = transactions.filter((tx) => {
    if (tx.type !== "driver_earning" || tx.status !== "success") return false;
    return new Date(tx.created_at) >= start;
  });

  const completedRides = filterRidesByPeriod(rides, period);

  const totalKes = earningTransactions.reduce(
    (sum, tx) => sum + tx.amount_kes,
    0
  );

  const fareKes = completedRides.reduce(
    (sum, ride) => sum + (ride.driver_share_kes ?? 0),
    0
  );
  const tipKes = completedRides.reduce(
    (sum, ride) => sum + (ride.tip_kes ?? 0),
    0
  );
  const bonusKes = completedRides.reduce(
    (sum, ride) => sum + (ride.bonus_kes ?? 0),
    0
  );

  return {
    totalKes,
    ridesCount: completedRides.length,
    transactions: earningTransactions,
    fareKes,
    tipKes,
    bonusKes,
  };
}

export function parseEarningsSummaryRpc(data: Record<string, unknown>): EarningsSummary {
  const dailyRaw = (data.daily as Array<Record<string, unknown>> | undefined) ?? [];
  return {
    totalKes: Number(data.total_kes ?? 0),
    ridesCount: Number(data.rides_count ?? 0),
    transactions: [],
    fareKes: Number(data.fare_kes ?? 0),
    tipKes: Number(data.tip_kes ?? 0),
    bonusKes: Number(data.bonus_kes ?? 0),
    daily: dailyRaw.map((row) => ({
      day: String(row.day ?? ""),
      totalKes: Number(row.total_kes ?? 0),
      fareKes: Number(row.fare_kes ?? 0),
      tipKes: Number(row.tip_kes ?? 0),
      bonusKes: Number(row.bonus_kes ?? 0),
      tripCount: Number(row.trip_count ?? 0),
    })),
  };
}

export function formatOnlineHours(totalSeconds: number): string {
  if (totalSeconds <= 0) return "—";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}
