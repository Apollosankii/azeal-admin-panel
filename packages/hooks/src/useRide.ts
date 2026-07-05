import {
  useQuery,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import {
  getRideById,
  getRidesByRider,
  getRidesByDriver,
  getActiveRideForRider,
  getActiveRideForDriver,
  getMatchedRidesForDriver,
  getActiveRides,
  updateRideStatus,
  bookRide,
  callMatchDriver,
  type Ride,
  type RideStatusAction,
  type Coordinates,
  type KES,
  kes,
} from "@ride-hailing/core";

export const rideKeys = {
  all: ["rides"] as const,
  detail: (id: string) => [...rideKeys.all, "detail", id] as const,
  byRider: (riderId: string) => [...rideKeys.all, "rider", riderId] as const,
  byDriver: (driverId: string) => [...rideKeys.all, "driver", driverId] as const,
  active: () => [...rideKeys.all, "active"] as const,
};

export interface UseRideOptions {
  /** Default false — prefer realtime or explicit polling */
  refetchInterval?: number | false;
  /** Default "always" — set false on post-complete screens to avoid stale refetch clobbering cache */
  refetchOnMount?: boolean | "always";
}

function mergeRideDetailCache(
  queryClient: QueryClient,
  rideId: string,
  patch: Partial<Ride>
): void {
  queryClient.setQueryData<Ride>(rideKeys.detail(rideId), (current) => {
    if (!current) return { ...patch } as Ride;
    const next = { ...current, ...patch };
    if (current.status === "completed" && patch.status && patch.status !== "completed") {
      next.status = "completed";
    }
    return next;
  });
}

export function useRide(
  rideId: string | null | undefined,
  options?: UseRideOptions
) {
  return useQuery({
    queryKey: rideKeys.detail(rideId ?? ""),
    queryFn: () => getRideById(rideId!),
    enabled: !!rideId,
    staleTime: 0,
    refetchOnMount: options?.refetchOnMount ?? "always",
    refetchInterval: options?.refetchInterval ?? false,
  });
}

export function useRiderRides(riderId: string | null | undefined) {
  return useQuery({
    queryKey: rideKeys.byRider(riderId ?? ""),
    queryFn: () => getRidesByRider(riderId!),
    enabled: !!riderId,
  });
}

export function useActiveRideForRider(
  riderId: string | null | undefined,
  options?: UseRideOptions
) {
  return useQuery({
    queryKey: [...rideKeys.byRider(riderId ?? ""), "active"] as const,
    queryFn: () => getActiveRideForRider(riderId!),
    enabled: !!riderId,
    staleTime: 0,
    refetchOnMount: "always",
    refetchInterval: options?.refetchInterval ?? 15_000,
  });
}

export function useDriverRides(driverId: string | null | undefined) {
  return useQuery({
    queryKey: rideKeys.byDriver(driverId ?? ""),
    queryFn: () => getRidesByDriver(driverId!),
    enabled: !!driverId,
  });
}

export function useActiveRideForDriver(
  driverId: string | null | undefined,
  options?: UseRideOptions
) {
  return useQuery({
    queryKey: [...rideKeys.byDriver(driverId ?? ""), "active"] as const,
    queryFn: () => getActiveRideForDriver(driverId!),
    enabled: !!driverId,
    staleTime: 0,
    refetchOnMount: "always",
    refetchInterval: options?.refetchInterval ?? 15_000,
  });
}

export function useMatchedRidesForDriver(driverId: string | null | undefined) {
  return useQuery({
    queryKey: [...rideKeys.byDriver(driverId ?? ""), "matched"] as const,
    queryFn: () => getMatchedRidesForDriver(driverId!),
    enabled: !!driverId,
    staleTime: 0,
    refetchInterval: 10_000,
  });
}

export function useActiveRides() {
  return useQuery({
    queryKey: rideKeys.active(),
    queryFn: getActiveRides,
    refetchInterval: 15_000,
  });
}

export interface BookRideParams {
  riderId: string;
  pickup: Coordinates;
  dropoff: Coordinates;
  /** Optional stale-quote check; server computes authoritative fare */
  fareKes?: KES;
  supabaseUrl: string;
  pickupAddress?: string;
  dropoffAddress?: string;
  distanceM?: number;
  serviceTier?: string;
  idempotencyKey?: string;
  promoCode?: string;
  waypoints?: Array<{ lat: number; lng: number; order?: number }>;
}

export function useBookRide() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: BookRideParams) =>
      bookRide(
        {
          riderId: params.riderId,
          pickup: params.pickup,
          dropoff: params.dropoff,
          fareKes: params.fareKes,
          pickupAddress: params.pickupAddress,
          dropoffAddress: params.dropoffAddress,
          distanceM: params.distanceM,
          serviceTier: params.serviceTier,
          idempotencyKey: params.idempotencyKey,
          promoCode: params.promoCode,
          waypoints: params.waypoints,
        },
        params.supabaseUrl
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rideKeys.all });
    },
  });
}

/** Keep rider home + ride screens in sync immediately after a cancel. */
export function applyRideCancelledToCache(
  queryClient: QueryClient,
  rideId: string
): void {
  const ride = queryClient.getQueryData<Ride>(rideKeys.detail(rideId));

  if (ride) {
    queryClient.setQueryData<Ride>(rideKeys.detail(rideId), {
      ...ride,
      status: "cancelled",
    });
    queryClient.setQueryData<Ride | null>(
      [...rideKeys.byRider(ride.rider_id), "active"] as const,
      (current) => (current?.id === rideId ? null : current)
    );
  }

  queryClient.setQueriesData<Ride | null>(
    {
      predicate: (query) =>
        query.queryKey[0] === rideKeys.all[0] &&
        query.queryKey.includes("active"),
    },
    (current) => (current?.id === rideId ? null : current)
  );
}

/** Keep trip-complete UI stable after server confirms completion. */
export function applyRideCompletedToCache(
  queryClient: QueryClient,
  rideId: string
): void {
  const ride = queryClient.getQueryData<Ride>(rideKeys.detail(rideId));
  if (!ride) return;

  const sharePct = ride.driver_share_pct ?? 0.8;
  const driverShare =
    ride.driver_share_kes ?? Math.round(ride.fare_kes * sharePct);
  const platformFee = ride.platform_fee_kes ?? ride.fare_kes - driverShare;

  mergeRideDetailCache(queryClient, rideId, {
    status: "completed",
    completed_at: ride.completed_at ?? new Date().toISOString(),
    driver_share_kes: kes(driverShare),
    platform_fee_kes: kes(platformFee),
    driver_share_pct: sharePct,
  });

  if (ride.driver_id) {
    queryClient.setQueryData<Ride | null>(
      [...rideKeys.byDriver(ride.driver_id), "active"] as const,
      (current) => (current?.id === rideId ? null : current)
    );
  }

  queryClient.setQueryData<Ride | null>(
    [...rideKeys.byRider(ride.rider_id), "active"] as const,
    (current) => (current?.id === rideId ? null : current)
  );
}

/** Apply match-driver / rematch response so UI updates before realtime refetch. */
export function applyRideMatchToCache(
  queryClient: QueryClient,
  rideId: string,
  patch: { status: string; driver_id?: string | null }
): void {
  const ride = queryClient.getQueryData<Ride>(rideKeys.detail(rideId));
  if (!ride) return;

  const status = patch.status as Ride["status"];
  queryClient.setQueryData<Ride>(rideKeys.detail(rideId), {
    ...ride,
    status,
    driver_id: patch.driver_id ?? ride.driver_id,
  });

  if (
    status === "matched" ||
    status === "accepted" ||
    status === "arriving" ||
    status === "in_progress" ||
    status === "requested" ||
    status === "no_driver_found"
  ) {
    const updated: Ride = {
      ...ride,
      status,
      driver_id: patch.driver_id ?? ride.driver_id,
    };
    queryClient.setQueryData<Ride | null>(
      [...rideKeys.byRider(ride.rider_id), "active"] as const,
      (current) => (!current || current.id === rideId ? updated : current)
    );
  }
}

export function useUpdateRideStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      rideId,
      action,
      driverId,
      cancelReason,
      pickupPin,
    }: {
      rideId: string;
      action: RideStatusAction;
      driverId?: string;
      cancelReason?: string;
      pickupPin?: string;
    }) => updateRideStatus(rideId, action, { driverId, cancelReason, pickupPin }),
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: rideKeys.detail(variables.rideId) });
      if (variables.action === "cancel") {
        applyRideCancelledToCache(queryClient, variables.rideId);
        return { previous: null as Ride | null };
      }
      const ride = queryClient.getQueryData<Ride>(rideKeys.detail(variables.rideId));
      if (!ride) return { previous: null as Ride | null };

      // Never optimistically complete — navigation must wait for server settlement.
      const optimisticMap: Record<string, Partial<Ride>> = {
        accept: { status: "accepted", accepted_at: new Date().toISOString() },
        arrive: { status: "arriving", arrived_at: new Date().toISOString() },
      };
      const patch = optimisticMap[variables.action];
      if (patch) {
        queryClient.setQueryData<Ride>(rideKeys.detail(variables.rideId), {
          ...ride,
          ...patch,
        });
        return { previous: ride };
      }
      return { previous: null as Ride | null };
    },
    onSuccess: (result, variables) => {
      if (variables.action === "complete" && result.status === "completed") {
        applyRideCompletedToCache(queryClient, variables.rideId);
        queryClient.invalidateQueries({
          predicate: (query) =>
            query.queryKey[0] === rideKeys.all[0] && query.queryKey[1] !== "detail",
        });
        return;
      }
      queryClient.invalidateQueries({ queryKey: rideKeys.detail(variables.rideId) });
      queryClient.invalidateQueries({ queryKey: rideKeys.all });
    },
    onError: (_err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData<Ride>(
          rideKeys.detail(variables.rideId),
          context.previous
        );
      }
      queryClient.invalidateQueries({ queryKey: rideKeys.detail(variables.rideId) });
      queryClient.invalidateQueries({ queryKey: rideKeys.all });
    },
  });
}

export function useRematchRide() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (rideId: string) => callMatchDriver(rideId),
    onSuccess: (result, rideId) => {
      applyRideMatchToCache(queryClient, rideId, {
        status: result.status,
        driver_id: result.driver_id,
      });
      void queryClient.invalidateQueries({ queryKey: rideKeys.detail(rideId) });
      queryClient.invalidateQueries({ queryKey: rideKeys.all });
    },
  });
}

export type { Ride, RideStatusAction, Coordinates };
