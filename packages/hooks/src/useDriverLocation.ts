import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getDriverLocation,
  getDriverProfile,
  getSupabaseConfig,
  updateDriverLocation,
  updateDriverOnlineStatus,
  updateDriverApprovalStatus,
  listAvailableDrivers,
  LOCATION_UPDATE_INTERVAL_MS,
  type Coordinates,
  type DriverApprovalStatus,
  type DriverLocation,
  type DriverProfile,
} from "@ride-hailing/core";

export const driverKeys = {
  all: ["drivers"] as const,
  location: (driverId: string) => [...driverKeys.all, "location", driverId] as const,
  profile: (userId: string) => [...driverKeys.all, "profile", userId] as const,
  available: () => [...driverKeys.all, "available"] as const,
};

export function useDriverLocation(
  driverId: string | null | undefined,
  options?: { refetchInterval?: number | false }
) {
  return useQuery({
    queryKey: driverKeys.location(driverId ?? ""),
    queryFn: () => getDriverLocation(driverId!),
    enabled: !!driverId,
    refetchInterval: options?.refetchInterval ?? LOCATION_UPDATE_INTERVAL_MS,
  });
}

export function useUpdateDriverLocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      driverId,
      location,
    }: {
      driverId: string;
      location: Coordinates & { heading?: number | null };
    }) => updateDriverLocation(driverId, location),
    onSuccess: (data: DriverLocation) => {
      queryClient.setQueryData(
        driverKeys.location(data.driver_id),
        data
      );
    },
  });
}

export function useDriverProfile(userId: string | null | undefined) {
  const supabaseReady = !!getSupabaseConfig();

  return useQuery({
    queryKey: driverKeys.profile(userId ?? ""),
    queryFn: () => getDriverProfile(userId!),
    enabled: !!userId && supabaseReady,
  });
}

export function useUpdateDriverOnlineStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      isOnline,
    }: {
      userId: string;
      isOnline: boolean;
    }) => updateDriverOnlineStatus(userId, isOnline),
    onMutate: async ({ userId, isOnline }) => {
      await queryClient.cancelQueries({ queryKey: driverKeys.profile(userId) });
      const previous = queryClient.getQueryData<DriverProfile>(
        driverKeys.profile(userId)
      );
      if (previous) {
        queryClient.setQueryData(driverKeys.profile(userId), {
          ...previous,
          is_online: isOnline,
        });
      }
      return { previous, userId };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          driverKeys.profile(context.userId),
          context.previous
        );
      }
    },
    onSuccess: (profile: DriverProfile) => {
      queryClient.setQueryData(
        driverKeys.profile(profile.user_id),
        profile
      );
      queryClient.invalidateQueries({ queryKey: driverKeys.available() });
    },
  });
}

export function useUpdateDriverApprovalStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      status,
    }: {
      userId: string;
      status: DriverApprovalStatus;
    }) => updateDriverApprovalStatus(userId, status),
    onSuccess: (profile: DriverProfile) => {
      queryClient.setQueryData(
        driverKeys.profile(profile.user_id),
        profile
      );
      queryClient.invalidateQueries({ queryKey: driverKeys.available() });
    },
  });
}

export function useAvailableDrivers() {
  return useQuery({
    queryKey: driverKeys.available(),
    queryFn: listAvailableDrivers,
    refetchInterval: 10000,
  });
}

export type {
  DriverLocation,
  DriverProfile,
  DriverApprovalStatus,
  Coordinates,
};
