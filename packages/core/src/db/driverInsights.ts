import type {
  DriverAchievement,
  DriverQuest,
  SurgeZoneInfo,
  SurgeZone,
} from "../types";
import {
  parseEarningsSummaryRpc,
  type EarningsPeriod,
  type EarningsSummary,
} from "../utils/earnings";
import { getSupabaseClient } from "../supabase/client";
import { cachedRpc } from "../lib/rpcCache";

const TWO_MIN = 2 * 60_000;

export async function fetchDriverEarningsSummary(
  driverId: string,
  period: EarningsPeriod
): Promise<EarningsSummary | null> {
  return cachedRpc(
    "get_driver_earnings_summary",
    { p_driver_id: driverId, p_period: period },
    TWO_MIN,
    async () => {
      const { data, error } = await getSupabaseClient().rpc("get_driver_earnings_summary", {
        p_driver_id: driverId,
        p_period: period,
      });
      if (error || !data) return null;
      return parseEarningsSummaryRpc(data as Record<string, unknown>);
    }
  );
}

export async function fetchDriverOnlineHours(
  driverId: string,
  period: EarningsPeriod
): Promise<number> {
  return cachedRpc(
    "get_driver_online_hours",
    { p_driver_id: driverId, p_period: period },
    TWO_MIN,
    async () => {
      const { data, error } = await getSupabaseClient().rpc("get_driver_online_hours", {
        p_driver_id: driverId,
        p_period: period,
      });
      if (error || data == null) return 0;
      return Number(data);
    }
  );
}

export async function startDriverSession(driverId: string): Promise<string | null> {
  const { data, error } = await getSupabaseClient().rpc("start_driver_session", {
    p_driver_id: driverId,
  });
  if (error) return null;
  return data as string;
}

export async function endDriverSession(driverId: string): Promise<boolean> {
  const { error } = await getSupabaseClient().rpc("end_driver_session", {
    p_driver_id: driverId,
  });
  return !error;
}

export async function fetchDriverAchievements(
  driverId: string
): Promise<DriverAchievement[]> {
  const { data, error } = await getSupabaseClient().rpc("get_driver_achievements", {
    p_driver_id: driverId,
  });
  if (error || !data) return [];
  return (data as Array<Record<string, unknown>>).map((row) => ({
    code: String(row.code ?? ""),
    label: String(row.label ?? ""),
    icon: String(row.icon ?? "star"),
    earned_at: String(row.earned_at ?? ""),
  }));
}

export async function fetchActiveDriverQuest(
  driverId: string
): Promise<DriverQuest | null> {
  const { data, error } = await getSupabaseClient().rpc("get_active_driver_quest", {
    p_driver_id: driverId,
  });
  if (error || !data) return null;
  const row = data as Record<string, unknown>;
  return {
    id: String(row.id ?? ""),
    title: String(row.title ?? ""),
    trip_goal: Number(row.trip_goal ?? 0),
    bonus_kes: Number(row.bonus_kes ?? 0),
    trips_completed: Number(row.trips_completed ?? 0),
    ends_at: String(row.ends_at ?? ""),
  };
}

const SURGE_TTL = 30_000;

export async function fetchNearbySurge(
  lat: number,
  lng: number
): Promise<SurgeZoneInfo | null> {
  return cachedRpc(
    "get_nearby_surge",
    { p_lat: lat, p_lng: lng },
    SURGE_TTL,
    async () => {
      const { data, error } = await getSupabaseClient().rpc("get_nearby_surge", {
        p_lat: lat,
        p_lng: lng,
      });
      if (error || !data) return null;
      const row = data as Record<string, unknown>;
      return {
        zone_id: String(row.zone_id ?? ""),
        name: String(row.name ?? ""),
        multiplier: Number(row.multiplier ?? 1),
        distance_m: row.distance_m != null ? Number(row.distance_m) : undefined,
      };
    }
  );
}

export async function fetchActiveSurgeZones(): Promise<SurgeZone[]> {
  const { data, error } = await getSupabaseClient()
    .from("surge_zones")
    .select("*")
    .eq("is_active", true)
    .order("name");
  if (error) throw error;
  return (data ?? []) as SurgeZone[];
}
