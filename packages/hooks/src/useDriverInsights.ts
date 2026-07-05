import { useQuery } from "@tanstack/react-query";
import {
  fetchActiveDriverQuest,
  fetchActiveSurgeZones,
  fetchDriverAchievements,
  fetchDriverOnlineHours,
  fetchNearbySurge,
  type EarningsPeriod,
} from "@ride-hailing/core";

export const driverInsightKeys = {
  all: ["driverInsights"] as const,
  hours: (userId: string, period: EarningsPeriod) =>
    [...driverInsightKeys.all, "hours", userId, period] as const,
  achievements: (userId: string) =>
    [...driverInsightKeys.all, "achievements", userId] as const,
  quest: (userId: string) => [...driverInsightKeys.all, "quest", userId] as const,
  surge: (lat: number, lng: number) =>
    [...driverInsightKeys.all, "surge", lat, lng] as const,
  activeSurgeZones: ["activeSurgeZones"] as const,
};

export function useDriverOnlineHours(
  userId: string | null | undefined,
  period: EarningsPeriod = "today"
) {
  return useQuery({
    queryKey: driverInsightKeys.hours(userId ?? "", period),
    queryFn: () => fetchDriverOnlineHours(userId!, period),
    enabled: !!userId,
    staleTime: 60000,
  });
}

export function useDriverAchievements(userId: string | null | undefined) {
  return useQuery({
    queryKey: driverInsightKeys.achievements(userId ?? ""),
    queryFn: () => fetchDriverAchievements(userId!),
    enabled: !!userId,
    staleTime: 120000,
  });
}

export function useActiveQuest(userId: string | null | undefined) {
  return useQuery({
    queryKey: driverInsightKeys.quest(userId ?? ""),
    queryFn: () => fetchActiveDriverQuest(userId!),
    enabled: !!userId,
    staleTime: 60000,
  });
}

export function useNearbySurge(lat: number | null, lng: number | null) {
  return useQuery({
    queryKey: driverInsightKeys.surge(lat ?? 0, lng ?? 0),
    queryFn: () => fetchNearbySurge(lat!, lng!),
    enabled: lat != null && lng != null,
    staleTime: 120000,
  });
}

export function useActiveSurgeZones() {
  return useQuery({
    queryKey: driverInsightKeys.activeSurgeZones,
    queryFn: fetchActiveSurgeZones,
    staleTime: 120000,
    refetchInterval: 300_000,
  });
}

export type { SurgeZone } from "@ride-hailing/core";
